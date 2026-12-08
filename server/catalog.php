<?php
function remoteJson(string $url, array $headers = []): array {
    $h = curl_init($url);
    curl_setopt_array($h, [
        CURLOPT_RETURNTRANSFER=>true, CURLOPT_TIMEOUT=>10, CURLOPT_HTTPHEADER=>$headers,
        CURLOPT_FOLLOWLOCATION=>true, CURLOPT_MAXREDIRS=>3, CURLOPT_REDIR_PROTOCOLS=>CURLPROTO_HTTPS,
    ]);
    $body = curl_exec($h);
    $ok = curl_getinfo($h, CURLINFO_RESPONSE_CODE) === 200;
    if (!$ok || !$body) fail(503, 'The film catalog is unavailable. Try again.');
    return json_decode($body, true, 512, JSON_THROW_ON_ERROR);
}
const CINEMETA = 'https://v3-cinemeta.strem.io';
const FILM_GENRES = ['Action','Adventure','Animation','Biography','Comedy','Crime','Documentary','Drama','Family','Fantasy','History','Horror','Mystery','Romance','Sci-Fi','Sport','Thriller','War','Western'];

function catalog(string $query, string $genre, int $skip): array {
    if ($genre !== '' && !in_array($genre, FILM_GENRES, true)) fail(422, 'Unknown genre.');
    $options = ['search'=>$query, 'genre'=>$genre, 'skip'=>$skip];
    $extra = http_build_query(array_filter($options), '', '&', PHP_QUERY_RFC3986);
    $payload = remoteJson(CINEMETA . '/catalog/movie/top' . ($extra ? '/' . $extra : '') . '.json');
    $rows = $payload['metas'] ?? [];
    $films = [];
    foreach ($rows as $row) {
        $id = $row['id'] ?? '';
        if (!preg_match('/^tt\d+$/D', $id) || empty($row['name'])) continue;
        $films[$id] = [
            'id'=>$id, 'title'=>$row['name'], 'year'=>$row['releaseInfo'] ?? '',
            'tags'=>$row['genres'] ?? $row['genre'] ?? [],
            'description'=>$row['description'] ?? '', 'poster'=>$row['poster'] ?? '',
        ];
    }
    // Search previews may omit genres. Resolve those films in parallel.
    $missing = array_filter($films, fn($film) => !$film['tags']);
    if ($missing) {
        $multi = curl_multi_init();
        $requests = [];
        foreach ($missing as $id => $film) {
            $request = curl_init(CINEMETA . '/meta/movie/' . $id . '.json');
            curl_setopt_array($request, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_TIMEOUT=>5]);
            curl_multi_add_handle($multi, $request);
            $requests[$id] = $request;
        }
        do {
            $status = curl_multi_exec($multi, $running);
            if ($running && $status === CURLM_OK && curl_multi_select($multi) === -1) usleep(10000);
        } while ($running && $status === CURLM_OK);
        foreach ($requests as $id => $request) {
            if (curl_getinfo($request, CURLINFO_RESPONSE_CODE) === 200) {
                $meta = json_decode(curl_multi_getcontent($request), true)['meta'] ?? [];
                $films[$id]['tags'] = $meta['genres'] ?? $meta['genre'] ?? [];
            }
            curl_multi_remove_handle($multi, $request);
        }
        curl_multi_close($multi);
    }
    if ($genre !== '') $films = array_filter($films, fn($film) => in_array($genre, $film['tags'], true));
    // Catalog offsets advance in batches of 50 even when individual rows are omitted.
    return ['genres'=>FILM_GENRES, 'films'=>array_values($films), 'next'=>$query === '' && $rows && $skip < 10000 ? $skip + 50 : null];
}
