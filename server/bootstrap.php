<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off','samesite'=>'Lax','path'=>'/']);
ini_set('session.use_strict_mode','1');
session_start();
class ApiError extends RuntimeException {}
function fail(int $code, string $message): never { throw new ApiError($message, $code); }
function db(): PDO {
    static $pdo;
    return $pdo ??= new PDO(getenv('DB_DSN') ?: 'mysql:host=db;dbname=movie_night;charset=utf8mb4',getenv('DB_USER') ?: 'movie',getenv('DB_PASSWORD') ?: '',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
}
function sql(string $query, array $params=[]): PDOStatement {
    $s=db()->prepare($query); $s->execute($params); return $s;
}
function field(array $data,string $key,int $max): string {
    $s=$data[$key] ?? null;
    if (!is_string($s) || trim($s)==='' || strlen(trim($s))>$max) fail(422,'Check the '.$key.' field.');
    return trim($s);
}
function me(): ?array {
    if (!isset($_SESSION['uid'])) return null;
    return sql('SELECT id,name,email FROM users WHERE id=?',[$_SESSION['uid']])->fetch(PDO::FETCH_ASSOC) ?: null;
}
function signin(int $id): array {
    session_regenerate_id(true); $_SESSION=['uid'=>$id];
    return me();
}
function roomRow(string $code,int $uid,bool $lock=false): array {
    $r=sql('SELECT r.* FROM rooms r JOIN members m ON m.room=r.code WHERE r.code=? AND m.user_id=?'.($lock?' FOR UPDATE':''),[$code,$uid])->fetch(PDO::FETCH_ASSOC);
    if (!$r) fail(404,'Room unavailable. Join it with an invitation code.');
    return $r;
}
function nominees(array $r): array {
    $order = $r['phase']==='closed' ? 'total DESC,n.id' : 'n.id';
    return sql('SELECT n.id,n.movie_id,n.title,n.poster,COUNT(v.voter) AS total FROM nominees n LEFT JOIN votes v ON v.nominee=n.id AND v.round_no=? WHERE n.room=? AND n.active=1 GROUP BY n.id,n.movie_id,n.title,n.poster ORDER BY '.$order,[$r['round_no'],$r['code']])->fetchAll(PDO::FETCH_ASSOC);
}
function roomView(array $r,int $uid): array {
    $rows=nominees($r);
    if ($r['phase']!=='closed') foreach ($rows as &$row) unset($row['total']);
    $vote=sql('SELECT nominee FROM votes WHERE room=? AND voter=? AND round_no=?',[$r['code'],$uid,$r['round_no']])->fetchColumn();
    return ['room'=>$r,'nominees'=>$rows,'myVote'=>$vote ?: null,'memberCount'=>(int)sql('SELECT COUNT(*) FROM members WHERE room=?',[$r['code']])->fetchColumn()];
}
