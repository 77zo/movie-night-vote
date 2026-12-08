<?php
require dirname(__DIR__).'/server/bootstrap.php';
require dirname(__DIR__).'/server/catalog.php';
function run(): mixed {
    $op=$_GET['op'] ?? 'me';
    $method=$_SERVER['REQUEST_METHOD'];
    $read=in_array($op,['me','rooms','room','movies'],true);
    if ($method !== ($read ? 'GET' : 'POST')) fail(405,'Unsupported request method.');
    $d=[];
    if (!$read) {
        if (explode(';',$_SERVER['CONTENT_TYPE'] ?? '')[0] !== 'application/json') fail(415,'JSON required.');
        $d=json_decode(file_get_contents('php://input'),true);
        if (!is_array($d)) fail(400,'Invalid request.');
    }
    if ($op==='me') return me();
    if ($op==='register' || $op==='login') {
        $email=strtolower(field($d,'email',254));
        $password=$d['password'] ?? '';
        if (!filter_var($email,FILTER_VALIDATE_EMAIL) || !is_string($password) || strlen($password)>72) fail(422,'Check your email and password (maximum 72 bytes).');
        if ($op==='register') {
            $name=field($d,'name',80);
            if (strlen($password)<8) fail(422,'Use at least eight characters for your password.');
            try {sql('INSERT INTO users(name,email,secret) VALUES(?,?,?)',[$name,$email,password_hash($password,PASSWORD_DEFAULT)]);}
            catch(PDOException $e){if ($e->getCode()==='23000') fail(409,'An account already uses this email.'); throw $e;}
            return signin((int)db()->lastInsertId());
        }
        $u=sql('SELECT id,secret FROM users WHERE email=?',[$email])->fetch(PDO::FETCH_ASSOC);
        if (!$u || !password_verify($password,$u['secret'])) fail(401,'Email or password is incorrect.');
        return signin((int)$u['id']);
    }
    $user=me(); if (!$user) fail(401,'Please sign in.');
    $uid=(int)$user['id'];
    if ($op==='logout') {$_SESSION=[]; session_destroy(); return true;}
    if ($op==='profile') {sql('UPDATE users SET name=? WHERE id=?',[field($d,'name',80),$uid]); return me();}
    if ($op==='rooms') return sql('SELECT r.code,r.title,r.phase FROM rooms r JOIN members m ON m.room=r.code WHERE m.user_id=? ORDER BY created_at DESC',[$uid])->fetchAll(PDO::FETCH_ASSOC);
    if ($op==='movies') {
        $q=trim((string)($_GET['q'] ?? ''));
        if (strlen($q)>200) fail(422,'Search text is too long.');
        $skip=filter_var($_GET['skip'] ?? 0,FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>10000]]);
        if ($skip===false) fail(422,'Invalid catalog offset.');
        $result=catalog($q, (string)($_GET['genre'] ?? ''), $skip);
        // Remember only server-provided titles and poster URLs for nominations.
        foreach ($result['films'] as $film) $_SESSION['films'][$film['id']]=[$film['title'],$film['poster']];
        $_SESSION['films']=array_slice($_SESSION['films'] ?? [],-500,null,true);
        return $result;
    }
    if ($op==='create') {
        $title=field($d,'title',100); $code=strtoupper(bin2hex(random_bytes(4)));
        db()->beginTransaction();
        sql('INSERT INTO rooms(code,title,host) VALUES(?,?,?)',[$code,$title,$uid]);
        sql('INSERT INTO members VALUES(?,?)',[$code,$uid]); db()->commit(); return $code;
    }
    $code=strtoupper(trim((string)($_GET['code'] ?? $d['code'] ?? '')));
    if ($op==='join') {
        if (!sql('SELECT code FROM rooms WHERE code=?',[$code])->fetchColumn()) fail(404,'Invitation code not found.');
        sql('INSERT INTO members VALUES(?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id)',[$code,$uid]);return $code;
    }
    db()->beginTransaction();
    $r=roomRow($code,$uid,!$read);
    if ($op==='room') {$result=roomView($r,$uid);db()->commit();return $result;}
    if ((int)($d['round'] ?? 0)!==(int)$r['round_no']) fail(409,'The room has moved to another round. Refresh and try again.');
    if ($op==='nominate') {
        if ($r['phase']!=='nominating') fail(409,'Nominations are closed.');
        $id=field($d,'movie',64);$film=$_SESSION['films'][$id] ?? null;
        if (!$film) fail(422,'Refresh the catalog before nominating.');
        sql('INSERT INTO nominees(room,movie_id,title,poster) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE movie_id=VALUES(movie_id)',[$code,$id,...$film]);
    } elseif ($op==='vote') {
        $id=(int)($d['nominee'] ?? 0);
        if ($r['phase']!=='voting' || !sql('SELECT id FROM nominees WHERE room=? AND id=? AND active=1',[$code,$id])->fetchColumn()) fail(409,'This ballot is unavailable.');
        sql('INSERT INTO votes VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE nominee=VALUES(nominee)',[$code,$r['round_no'],$uid,$id]);
    } else {
        if ($uid!==(int)$r['host']) fail(403,'Only the host can change the round.');
        $rows=nominees($r);
        if ($op==='open' && $r['phase']==='nominating' && count($rows)>=2) {
            sql("UPDATE rooms SET phase='voting' WHERE code=?",[$code]);
        } elseif ($op==='close' && $r['phase']==='voting' && (int)($rows[0]['total'] ?? 0)>0) {
            sql("UPDATE rooms SET phase='closed' WHERE code=?",[$code]);
        } elseif ($op==='runoff' && $r['phase']==='closed' && count($rows)>1 && $rows[0]['total']===$rows[1]['total']) {
            foreach ($rows as $film) if ($film['total']!==$rows[0]['total']) sql('UPDATE nominees SET active=0 WHERE id=?',[$film['id']]);
            sql("UPDATE rooms SET phase='voting',round_no=round_no+1 WHERE code=?",[$code]);
        } else fail(409,'The room is not ready for that action.');
    }
    db()->commit();return true;
}
try {echo json_encode(run(),JSON_THROW_ON_ERROR);}
catch(Throwable $e){
    if (isset($_SESSION['uid'])) {try {if(db()->inTransaction()) db()->rollBack();} catch(Throwable) {}}
    $known=$e instanceof ApiError;
    http_response_code($known ? $e->getCode() : 500);
    if (!$known) error_log($e->getMessage());
    echo json_encode(['error'=>$known ? $e->getMessage() : 'The service could not complete the request.']);
}
