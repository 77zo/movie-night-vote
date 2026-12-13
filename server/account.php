<?php
function logout(): bool
{
    $_SESSION = [];
    $options = session_get_cookie_params();
    unset($options['lifetime']);
    setcookie(session_name(), '', ['expires' => time() - 3600] + $options);
    session_destroy();
    return true;
}

function attempt(string $email): string
{
    $bucket = hash('sha256', $email . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''));
    sql('DELETE FROM login_attempts WHERE expires<=UNIX_TIMESTAMP()');
    sql(
        'INSERT INTO login_attempts VALUES(?,1,UNIX_TIMESTAMP()+900)
        ON DUPLICATE KEY UPDATE attempts=attempts+1',
        [$bucket],
    );
    if (sql('SELECT attempts FROM login_attempts WHERE bucket=?', [$bucket])->fetchColumn() > 5) {
        fail(429, 'LIMIT', 'Try again in 15 minutes.');
    }
    return $bucket;
}

function account(string $op, array $user, array $data): mixed
{
    $id = $user['id'];
    $bucket = attempt($user['email']);
    db()->beginTransaction();
    $hash = sql('SELECT secret FROM users WHERE id=? AND auth_version=? FOR UPDATE', [
        $id,
        $_SESSION['version'],
    ])->fetchColumn();
    if (
        !$hash ||
        !is_string($data['current'] ?? null) ||
        !password_verify($data['current'], $hash)
    ) {
        fail(403, 'PASSWORD', 'Incorrect password.');
    }
    sql('DELETE FROM login_attempts WHERE bucket=?', [$bucket]);
    if ($op === 'delete_account') {
        if (
            sql(
                "SELECT 1 FROM members m JOIN rooms r ON r.code=m.room WHERE m.user_id=? AND r.phase='voting'",
                [$id],
            )->fetchColumn()
        ) {
            fail(409, 'WAIT', 'Wait until voting closes.');
        }
        if (sql('SELECT 1 FROM rooms WHERE host=?', [$id])->fetchColumn()) {
            fail(409, 'TRANSFER', 'Transfer or delete hosted rooms first.');
        }
        sql('DELETE FROM users WHERE id=?', [$id]);
        db()->commit();
        return logout();
    }
    if ($op === 'password') {
        $pass = $data['password'] ?? null;
        if (
            !is_string($pass) ||
            str_contains($pass, chr(0)) ||
            mb_strlen($pass) < 8 ||
            strlen($pass) > 72
        ) {
            fail(422, 'LENGTH', 'Invalid password length.');
        }
        sql('UPDATE users SET secret=?,auth_version=auth_version+1 WHERE id=?', [
            password_hash($pass, PASSWORD_DEFAULT),
            $id,
        ]);
    } else {
        $email = strtolower(field($data, 'email', 254));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            fail(422, 'EMAIL', 'Invalid email.');
        }
        try {
            sql('UPDATE users SET email=?,auth_version=auth_version+1 WHERE id=?', [$email, $id]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                fail(409, 'EMAIL_TAKEN', 'An account already uses this email.');
            }
            throw $e;
        }
    }
    db()->commit();
    return signin($id);
}
