<?php
declare(strict_types=1);

// Configure JSON API headers and secure session cookies
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
session_set_cookie_params([
    'httponly' => true,
    'secure' =>
        (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
        (getenv('TRUST_PROXY') === '1' && ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'),
    'samesite' => 'Lax',
    'path' => '/',
]);
ini_set('session.use_strict_mode', '1');
session_start();

/**
 * Custom exception for controlled HTTP API error responses.
 */
class ApiError extends RuntimeException
{
    public string $key;
}

function fail(int $code, string $key, string $message): never
{
    $error = new ApiError($message, $code);
    $error->key = $key;
    throw $error;
}

/**
 * Returns a shared PDO database connection using environment configuration.
 */
function db(): PDO
{
    static $pdo;
    if ($pdo === null) {
        $pdo = new PDO(
            getenv('DB_DSN') ?: 'mysql:host=db;dbname=movie_night;charset=utf8mb4',
            getenv('DB_USER') ?: 'movie',
            getenv('DB_PASSWORD') ?: '',
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_EMULATE_PREPARES => false,
            ],
        );
    }
    return $pdo;
}

/**
 * Executes a prepared SQL statement safely with bound parameters.
 */
function sql(string $query, array $params = []): PDOStatement
{
    $s = db()->prepare($query);
    $s->execute($params);
    return $s;
}

/**
 * Validates and trims a required string field from JSON input.
 */
function field(array $data, string $key, int $max): string
{
    $s = $data[$key] ?? null;
    if (!is_string($s) || trim($s) === '' || mb_strlen(trim($s)) > $max) {
        fail(422, 'FIELD', 'Check the ' . $key . ' field.');
    }
    return trim($s);
}

/**
 * Returns the currently authenticated user, or null if not signed in.
 */
function me(): ?array
{
    if (!isset($_SESSION['uid'])) {
        return null;
    }
    return sql(
        'SELECT id,name,email,created_at,(SELECT COUNT(*) FROM members WHERE user_id=users.id) AS rooms FROM users WHERE id=? AND auth_version=?',
        [$_SESSION['uid'], $_SESSION['version'] ?? 0],
    )->fetch(PDO::FETCH_ASSOC) ?:
        null;
}

/**
 * Establishes a fresh authenticated session after login or registration.
 */
function signin(int $id): array
{
    session_regenerate_id(true);
    $_SESSION = [
        'uid' => $id,
        'version' => sql('SELECT auth_version FROM users WHERE id=?', [$id])->fetchColumn(),
    ];
    return me();
}

/**
 * Loads a room row if the user is a member; optionally locks it for updates.
 */
function roomRow(string $code, int $uid, bool $lock = false): array
{
    $r = sql(
        'SELECT r.* FROM rooms r JOIN members m ON m.room=r.code WHERE r.code=? AND m.user_id=?' .
            ($lock ? ' FOR UPDATE' : ''),
        [$code, $uid],
    )->fetch(PDO::FETCH_ASSOC);
    if (!$r) {
        fail(404, 'UNAVAILABLE', 'Room unavailable. Join it with an invitation code.');
    }
    return $r;
}

/**
 * Fetches active nominees for a room with nominator name and current-round vote count.
 */
function nominees(array $r): array
{
    $order = $r['phase'] === 'closed' ? 'total DESC, n.id' : 'n.id';
    return sql(
        'SELECT n.id, n.movie_id, n.title, n.poster, n.release_year, n.genres, n.description, ' .
            'n.nominated_by, u.name AS nominated_by_name, COUNT(v.voter) AS total ' .
            'FROM nominees n ' .
            'LEFT JOIN users u ON u.id = n.nominated_by ' .
            'LEFT JOIN votes v ON v.nominee=n.id AND v.round_no=? ' .
            'WHERE n.room=? AND n.active=1 ' .
            'GROUP BY n.id, n.movie_id, n.title, n.poster, n.release_year, n.genres, n.description, n.nominated_by, u.name ' .
            'ORDER BY ' .
            $order,
        [$r['round_no'], $r['code']],
    )->fetchAll(PDO::FETCH_ASSOC);
}

/**
 * Builds the complete room state payload: room, nominees, members, vote, and winner details.
 */
function roomView(array $r, int $uid): array
{
    $rows = nominees($r);
    $closed = $r['phase'] === 'closed';
    if (!$closed) {
        foreach ($rows as &$row) {
            unset($row['total']);
        }
        unset($row);
    }

    $vote = sql('SELECT nominee FROM votes WHERE room=? AND voter=? AND round_no=?', [
        $r['code'],
        $uid,
        $r['round_no'],
    ])->fetchColumn();

    $members = sql(
        'SELECT u.id, u.name, (u.id = ?) AS is_host, (v.voter IS NOT NULL) AS has_voted ' .
            'FROM members m ' .
            'JOIN users u ON u.id = m.user_id ' .
            'LEFT JOIN votes v ON v.room = m.room AND v.round_no = ? AND v.voter = m.user_id ' .
            'WHERE m.room = ? ' .
            'ORDER BY is_host DESC, u.name ASC',
        [(int) $r['host'], (int) $r['round_no'], $r['code']],
    )->fetchAll(PDO::FETCH_ASSOC);

    foreach ($members as &$member) {
        $member['id'] = (int) $member['id'];
        $member['isHost'] = (bool) $member['is_host'];
        $member['hasVoted'] = (bool) $member['has_voted'];
        unset($member['is_host'], $member['has_voted']);
    }
    unset($member);

    $winner = null;
    $tiedNominees = [];
    if ($closed && !empty($rows)) {
        $tiedNominees = ballotLeaders($rows);
        foreach ($tiedNominees as $item) {
            if ((int) $item['id'] === (int) $r['winner_nominee']) {
                $winner = $item;
            }
        }
        if (!$winner && count($tiedNominees) === 1) {
            $winner = $tiedNominees[0];
        }
    }

    return [
        'room' => $r,
        'history' => sql(
            'SELECT round_no,title,total FROM winners WHERE room=? AND round_no<? ORDER BY round_no DESC',
            [$r['code'], $r['round_no']],
        )->fetchAll(PDO::FETCH_ASSOC),
        'now' => microtime(true),
        'blocked' => (int)$r['host'] === $uid ? sql(
            'SELECT u.id,u.name FROM room_blocks b JOIN users u ON u.id=b.user_id WHERE b.room=?',
            [$r['code']]
        )->fetchAll(PDO::FETCH_ASSOC) : [],
        'nominees' => $rows,
        'myVote' => $vote ?: null,
        'memberCount' => count($members),
        'members' => $members,
        'winner' => $winner,
        'tieBroken' => (bool) ($r['tie_broken'] ?? false),
        'tiedNominees' => $tiedNominees,
    ];
}
