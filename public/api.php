<?php
require dirname(__DIR__) . '/server/bootstrap.php';
require dirname(__DIR__) . '/server/catalog.php';
require dirname(__DIR__) . '/server/ballot.php';
require dirname(__DIR__) . '/server/account.php';

/**
 * Translates an English movie synopsis into Arabic via Google Translate public endpoint.
 * Falls back to the original text if the translation request fails.
 */
function translateSynopsis(string $text): string
{
    if (getenv('DEMO_CATALOG') === '1' || in_array($text, array_column(require __DIR__.'/../server/demo.php','description'), true)) {
        return match ($text) {
            'Explorers cross a wormhole in search of a new home.'
                => 'يعبر مستكشفون ثقبًا دوديًا بحثًا عن موطن جديد.',
            'Two rival toys have to work together to find their way home.'
                => 'تتعاون لعبتان متنافستان للعودة إلى المنزل.',
            'A team of specialists sets out to plant an idea in a dream.'
                => 'يحاول فريق من المختصين زرع فكرة داخل حلم.',
            default => $text,
        };
    }
    $trimmed = trim($text);
    if ($trimmed === '') {
        return '';
    }

    $url =
        'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t&q=' .
        rawurlencode($trimmed);
    $h = curl_init($url);
    curl_setopt_array($h, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 2,
        CURLOPT_USERAGENT => 'Mozilla/5.0',
    ]);
    $body = curl_exec($h);
    $code = curl_getinfo($h, CURLINFO_RESPONSE_CODE);
    if ($code !== 200 || !$body) {
        return $trimmed;
    }
    $decoded = json_decode($body, true);
    if (!is_array($decoded) || empty($decoded[0]) || !is_array($decoded[0])) {
        return $trimmed;
    }
    $out = '';
    foreach ($decoded[0] as $segment) {
        if (is_array($segment) && isset($segment[0]) && is_string($segment[0])) {
            $out .= $segment[0];
        }
    }
    return $out !== '' ? $out : $trimmed;
}

/**
 * Main JSON API router handling authentication, catalog, rooms, nominations, and voting.
 */
function run(): mixed
{
    $op = $_GET['op'] ?? 'me';
    $method = $_SERVER['REQUEST_METHOD'];
    $read = in_array($op, ['me', 'rooms', 'room', 'movies'], true);
    if ($method !== ($read ? 'GET' : 'POST')) {
        fail(405, 'METHOD', 'Unsupported request method.');
    }

    $d = [];
    if (!$read) {
        if (explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0] !== 'application/json') {
            fail(415, 'JSON', 'JSON required.');
        }
        $d = json_decode(file_get_contents('php://input'), true);
        if (!is_array($d)) {
            fail(400, 'INVALID', 'Invalid request.');
        }
    }

    if ($op === 'me') {
        return me();
    }

    // Public authentication endpoints
    if ($op === 'register' || $op === 'login') {
        $email = strtolower(field($d, 'email', 254));
        $password = $d['password'] ?? '';
        if (
            !filter_var($email, FILTER_VALIDATE_EMAIL) ||
            !is_string($password) ||
            str_contains($password, chr(0)) ||
            strlen($password) > 72
        ) {
            fail(422, 'CREDENTIAL_FORMAT', 'Check your email and password (maximum 72 bytes).');
        }
        if ($op === 'register') {
            $name = field($d, 'name', 80);
            if (mb_strlen($password) < 8) {
                fail(422, 'SHORT', 'Use at least eight characters for your password.');
            }
            try {
                sql('INSERT INTO users(name,email,secret) VALUES(?,?,?)', [
                    $name,
                    $email,
                    password_hash($password, PASSWORD_DEFAULT),
                ]);
            } catch (PDOException $e) {
                if ($e->getCode() === '23000') {
                    fail(409, 'EMAIL_TAKEN', 'An account already uses this email.');
                }
                throw $e;
            }
            return signin((int) db()->lastInsertId());
        }
        $bucket = attempt($email);
        $u = sql('SELECT id,secret FROM users WHERE email=?', [$email])->fetch(PDO::FETCH_ASSOC);
        if (!$u || !password_verify($password, $u['secret'])) {
            fail(401, 'INVALID_LOGIN', 'Email or password is incorrect.');
        }
        sql('DELETE FROM login_attempts WHERE bucket=?', [$bucket]);
        return signin((int) $u['id']);
    }

    // All endpoints below require an active authenticated session
    $user = me();
    if (!$user) {
        fail(401, 'SIGN_IN', 'Please sign in.');
    }
    $uid = (int) $user['id'];

    if ($op === 'logout') {
        return logout();
    }
    if (in_array($op, ['password', 'delete_account', 'email'], true)) {
        return account($op, $user, $d);
    }

    if ($op === 'profile') {
        sql('UPDATE users SET name=? WHERE id=?', [field($d, 'name', 80), $uid]);
        return me();
    }

    if ($op === 'details') {
        $id = field($d, 'movie', 64);
        if (!isset($_SESSION['films'][$id]) || !preg_match('/^tt[0-9]+$/D', $id)) {
            fail(422, 'REFRESH', 'Refresh the catalog before nominating.');
        }
        $description = $_SESSION['films'][$id]['description'];
        if (!$description && getenv('DEMO_CATALOG') !== '1') {
            session_write_close();
            $meta = remoteJson(CINEMETA . '/meta/movie/' . $id . '.json')['meta'] ?? [];
            $description = (string) ($meta['description'] ?? '');
            session_start();
            if (($_SESSION['uid'] ?? null) !== $uid || !isset($_SESSION['films'][$id])) {
                fail(422, 'REFRESH', 'Refresh the catalog before nominating.');
            }
            $_SESSION['films'][$id]['description'] = $description;
        }
        return compact('description');
    }

    if ($op === 'translate') {
        $id = field($d, 'movie', 64);
        $text = $_SESSION['films'][$id]['description'] ?? null;
        if (isset($d['code'])) {
            $text = sql(
                'SELECT n.description FROM nominees n JOIN members m ON m.room=n.room WHERE n.movie_id=? AND n.room=? AND m.user_id=?',
                [$id, field($d, 'code', 8), $uid],
            )->fetchColumn();
        }
        if (!$text || strlen($text) > 4000) {
            fail(422, 'INVALID', 'Invalid request.');
        }
        session_write_close();
        $digest = hash('sha256', $text);
        $translated = sql('SELECT description_ar FROM translations WHERE digest=?', [
            $digest,
        ])->fetchColumn();
        if (!$translated) {
            $translated = translateSynopsis($text);
            if ($translated !== $text) {
                sql('INSERT IGNORE INTO translations VALUES(?,?)', [$digest, $translated]);
            }
        }
        return compact('translated');
    }

    if ($op === 'rooms') {
        return sql(
            'SELECT r.code,r.title,r.phase,r.round_no,(r.code=?) AS recent,
             (SELECT COUNT(*) FROM members WHERE room=r.code) AS size,
             EXISTS(SELECT 1 FROM votes WHERE room=r.code AND voter=m.user_id AND round_no=r.round_no) AS voted
             FROM rooms r JOIN members m ON m.room=r.code WHERE m.user_id=? ORDER BY created_at DESC',
            [$_SESSION['recent'] ?? '', $uid],
        )->fetchAll(PDO::FETCH_ASSOC);
    }

    if ($op === 'movies') {
        $q = trim((string) ($_GET['q'] ?? ''));
        if (strlen($q) > 200) {
            fail(422, 'SEARCH', 'Search text is too long.');
        }
        $skip = filter_var($_GET['skip'] ?? 0, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => 0, 'max_range' => 10000],
        ]);
        if ($skip === false) {
            fail(422, 'OFFSET', 'Invalid catalog offset.');
        }
        session_write_close();
        $result = catalog($q, (string) ($_GET['genre'] ?? ''), $skip, ($_GET['provider'] ?? '') === 'ghibli');

        session_start();
        if (($_SESSION['uid'] ?? null) !== $uid) {
            fail(401, 'SIGN_IN', 'Please sign in.');
        }
        // Cache server-validated movie metadata in the session for nomination integrity
        foreach ($result['films'] as $film) {
            $_SESSION['films'][$film['id']] = [
                'title' => $film['title'],
                'poster' => $film['poster'],
                'year' => (string) ($film['year'] ?? ''),
                'genres' => implode(', ', $film['tags'] ?? []),
                'description' => (string) ($film['description'] ?? ''),
            ];
        }
        $_SESSION['films'] = array_slice($_SESSION['films'] ?? [], -500, null, true);
        return $result;
    }

    if ($op === 'create') {
        $title = field($d, 'title', 100);
        db()->beginTransaction();
        for ($try = 0; $try < 3; ++$try) {
            $code = strtoupper(bin2hex(random_bytes(4)));
            try {
                sql('INSERT INTO rooms(code,title,host) VALUES(?,?,?)', [$code, $title, $uid]);
                break;
            } catch (PDOException $e) {
                if (($e->errorInfo[1] ?? null) !== 1062 || $try === 2) {
                    throw $e;
                }
            }
        }
        sql('INSERT INTO members(room,user_id) VALUES(?,?)', [$code, $uid]);
        db()->commit();
        return $code;
    }

    $code = strtoupper(trim((string) ($_GET['code'] ?? ($d['code'] ?? ''))));
    if (!preg_match('/^[0-9A-F]{8}$/D', $code)) {
        fail(422, 'INVITE', 'Invalid invitation code.');
    }
    if ($op === 'join') {
        // Serialize joins with host removals so a simultaneous invite cannot undo a block.
        db()->beginTransaction();
        if (!sql('SELECT code FROM rooms WHERE code=? FOR UPDATE', [$code])->fetchColumn()) {
            fail(404, 'ROOM_NOT_FOUND', 'Invitation code not found.');
        }
        if (sql('SELECT 1 FROM room_blocks WHERE room=? AND user_id=?', [$code,$uid])->fetchColumn()) {
            fail(403, 'BLOCKED', 'The host must allow you back into this room.');
        }
        sql(
            'INSERT INTO members(room,user_id) VALUES(?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id)',
            [$code, $uid],
        );
        db()->commit();
        return $code;
    }

    // Room-scoped actions inside a transaction
    db()->beginTransaction();
    $r = roomRow($code, $uid, !$read);
    if ($op === 'room') {
        $result = roomView($r, $uid);
        db()->commit();
        $_SESSION['recent'] = $code;
        return $result;
    }

    if ((int) ($d['round'] ?? 0) !== (int) $r['round_no']) {
        fail(409, 'STALE', 'The room has moved to another round. Refresh and try again.');
    }

    if (in_array($op, ['leave', 'remove_member', 'allow_member', 'transfer', 'delete_room'], true)) {
        $host = (int) $r['host'];
        if ($op !== 'leave' && $uid !== $host) {
            fail(403, 'HOST', 'Host required.');
        }
        if ($op === 'delete_room') {
            sql('DELETE FROM rooms WHERE code=?', [$code]);
        } elseif ($op === 'allow_member') {
            if (!sql('DELETE FROM room_blocks WHERE room=? AND user_id=?', [$code,(int)($d['member'] ?? 0)])->rowCount()) {
                fail(409,'MEMBER','Invalid member.');
            }
        } else {
            $target = $op === 'leave' ? $uid : (int) ($d['member'] ?? 0);
            if (
                $target === $host ||
                !sql('SELECT user_id FROM members WHERE room=? AND user_id=? FOR UPDATE', [
                    $code,
                    $target,
                ])->fetchColumn()
            ) {
                fail(409, 'MEMBER', 'Invalid member.');
            }
            if ($op === 'transfer') {
                sql('UPDATE rooms SET host=? WHERE code=?', [$target, $code]);
            } else {
                if ($r['phase'] === 'voting') {
                    fail(409, 'WAIT', 'Wait until voting closes.');
                }
                if ($op === 'remove_member') {
                    sql('INSERT INTO room_blocks(room,user_id) VALUES(?,?)', [$code,$target]);
                }
                sql('DELETE FROM members WHERE room=? AND user_id=?', [$code, $target]);
            }
        }
    } elseif ($op === 'nominate') {
        if ($r['phase'] !== 'nominating') {
            fail(409, 'NOMINATIONS', 'Nominations are closed.');
        }
        $id = field($d, 'movie', 64);
        $film = $_SESSION['films'][$id] ?? null;
        if (!$film) {
            fail(422, 'REFRESH', 'Refresh the catalog before nominating.');
        }
        if (
            sql('SELECT id FROM nominees WHERE room=? AND movie_id=? AND active=1', [
                $code,
                $id,
            ])->fetchColumn()
        ) {
            fail(409, 'DUPLICATE_FILM', 'Already nominated.');
        }
        $title = $film['title'];
        $poster = $film['poster'];
        $year = (string) ($film['year'] ?? '');
        $genres = (string) ($film['genres'] ?? '');
        $description = (string) ($film['description'] ?? '');
        sql(
            'INSERT INTO nominees(room,movie_id,title,poster,release_year,genres,description,nominated_by,active) VALUES(?,?,?,?,?,?,?,?,1) ' .
                'ON DUPLICATE KEY UPDATE title=VALUES(title), poster=VALUES(poster), release_year=VALUES(release_year), ' .
                'genres=VALUES(genres), description=VALUES(description), nominated_by=VALUES(nominated_by), active=1',
            [$code, $id, $title, $poster, $year, $genres, $description, $uid],
        );
    } elseif ($op === 'unnominate') {
        if ($r['phase'] !== 'nominating') {
            fail(409, 'NOMINATIONS', 'Nominations are closed.');
        }
        $nomineeId = (int) ($d['nominee'] ?? 0);
        $nom = sql('SELECT id, nominated_by FROM nominees WHERE id=? AND room=? AND active=1', [
            $nomineeId,
            $code,
        ])->fetch(PDO::FETCH_ASSOC);
        if (!$nom) {
            fail(404, 'NOMINEE', 'Nominee not found.');
        }
        if ($uid !== (int) $r['host'] && $uid !== (int) ($nom['nominated_by'] ?? 0)) {
            fail(403, 'OWNER', 'Only the host or the nominator can remove this film.');
        }
        sql('UPDATE nominees SET active=0 WHERE id=?', [$nomineeId]);
    } elseif ($op === 'vote') {
        $id = (int) ($d['nominee'] ?? 0);
        if ($r['voting_ends_at'] && time() >= $r['voting_ends_at']) {
            fail(409, 'EXPIRED', 'Voting expired.');
        }
        if (
            $r['phase'] !== 'voting' ||
            !sql('SELECT id FROM nominees WHERE room=? AND id=? AND active=1', [
                $code,
                $id,
            ])->fetchColumn()
        ) {
            fail(409, 'BALLOT', 'This ballot is unavailable.');
        }
        sql(
            'INSERT INTO votes(room,round_no,voter,nominee) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE nominee=VALUES(nominee)',
            [$code, $r['round_no'], $uid, $id],
        );
    } else {
        // Host-only phase transitions
        if ($uid !== (int) $r['host']) {
            fail(403, 'HOST_ONLY', 'Only the host can change the round.');
        }
        $rows = nominees($r);
        if ($op === 'open' && $r['phase'] === 'nominating' && count($rows) >= 2) {
            $minutes = $d['minutes'] ?? 0;
            if (!is_int($minutes) || $minutes < 0 || $minutes > 1440) {
                fail(422, 'DEADLINE', 'Invalid deadline.');
            }
            sql("UPDATE rooms SET phase='voting', voting_ends_at=? WHERE code=?", [
                $minutes ? time() + 60 * $minutes : null,
                $code,
            ]);
        } elseif ($op === 'close' && $r['phase'] === 'voting') {
            $leaders = ballotLeaders($rows);
            if (!$leaders) {
                if (!$r['voting_ends_at'] || time() < $r['voting_ends_at']) {
                    fail(409, 'EMPTY', 'No votes yet.');
                }
                sql("UPDATE rooms SET phase='nominating',voting_ends_at=NULL WHERE code=?", [
                    $code,
                ]);
            } elseif (count($leaders) > 1) {
                sql("UPDATE rooms SET phase='closed', voting_ends_at=NULL WHERE code=?", [$code]);
            } else {
                recordWinner($r, $leaders[0], false);
            }
        } elseif (
            $r['phase'] === 'closed' &&
            !$r['winner_nominee'] &&
            count($leaders = ballotLeaders($rows)) > 1 &&
            in_array($op, ['raffle', 'runoff'], true)
        ) {
            if ($op === 'raffle') {
                recordWinner($r, $leaders[random_int(0, count($leaders) - 1)], true);
            } else {
                foreach ($rows as $film) {
                    if ((int) $film['total'] !== (int) $leaders[0]['total']) {
                        sql('UPDATE nominees SET active=0 WHERE id=?', [$film['id']]);
                    }
                }
                sql("UPDATE rooms SET phase='voting',round_no=round_no+1 WHERE code=?", [$code]);
            }
        } elseif ($op === 'new_round' && $r['phase'] === 'closed' && $r['winner_nominee']) {
            sql('UPDATE nominees SET active=0 WHERE room=?', [$code]);
            sql(
                "UPDATE rooms SET phase='nominating',round_no=round_no+1,winner_nominee=NULL,tie_broken=0 WHERE code=?",
                [$code],
            );
        } else {
            fail(409, 'PHASE', 'The room is not ready for that action.');
        }
    }

    db()->commit();
    return true;
}

function recordWinner(array $room, array $winner, bool $tie): void
{
    sql(
        "UPDATE rooms SET phase='closed', winner_nominee=?, tie_broken=?, voting_ends_at=NULL WHERE code=?",
        [$winner['id'], (int) $tie, $room['code']],
    );
    sql('INSERT INTO winners VALUES(?,?,?,?)', [
        $room['code'],
        $room['round_no'],
        $winner['title'],
        $winner['total'],
    ]);
}

try {
    echo json_encode(run(), JSON_THROW_ON_ERROR);
} catch (Throwable $e) {
    if (isset($_SESSION['uid'])) {
        try {
            if (db()->inTransaction()) {
                db()->rollBack();
            }
        } catch (Throwable) {
        }
    }
    $known = $e instanceof ApiError;
    http_response_code($known ? $e->getCode() : 500);
    if (!$known) {
        error_log($e->getMessage());
    }
    echo json_encode([
        'code' => $known ? $e->key : 'SERVICE',
        'error' => $known ? $e->getMessage() : 'The service could not complete the request.',
    ]);
}
