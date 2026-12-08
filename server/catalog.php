<?php
function remoteJson(string $url, array $headers = []): array {
    $h = curl_init($url);
    curl_setopt_array($h, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_HTTPHEADER => $headers]);
    $body = curl_exec($h);
    $ok = curl_getinfo($h, CURLINFO_RESPONSE_CODE) === 200;
    if (!$ok || !$body) fail(503, 'The film catalog is unavailable. Try again.');
    return json_decode($body, true, 512, JSON_THROW_ON_ERROR);
}
function catalog(string $query): array {
    $token = getenv('TMDB_TOKEN');
    if ($token) {
        $endpoint = $query === '' ? 'trending/movie/week' : 'search/movie?query=' . rawurlencode($query);
        $headers = ['Authorization: Bearer ' . $token];
        $genres = array_column(remoteJson('https://api.themoviedb.org/3/genre/movie/list', $headers)['genres'], 'name', 'id');
        $rows = remoteJson('https://api.themoviedb.org/3/' . $endpoint, $headers)['results'];
        $films = [];
        foreach ($rows as $r) {
            $tags = array_map(fn($id) => $genres[$id] ?? 'Other', $r['genre_ids'] ?? []);
            $films[] = ['id'=>'tmdb-'.$r['id'],'title'=>$r['title'],'year'=>substr($r['release_date'] ?? '',0,4),'tags'=>$tags,'description'=>$r['overview'],'poster'=>empty($r['poster_path']) ? '' : 'https://image.tmdb.org/t/p/w342'.$r['poster_path']];
        }
        return ['source'=>'TMDB','films'=>$films];
    }
    return appleCatalog($query);
}

function appleCatalog(string $query): array {
    $films = [];
    $seenIds = [];
    // Prefer Saudi storefront links and add titles available on other charts.
    foreach (['sa', 'us', 'gb'] as $country) {
        try {
            $entries = remoteJson("https://itunes.apple.com/$country/rss/topmovies/limit=100/json")['feed']['entry'] ?? [];
        } catch (ApiError | JsonException) {
            continue;
        }
        foreach ($entries as $entry) {
            $id = $entry['id']['attributes']['im:id'] ?? '';
            $title = $entry['im:name']['label'] ?? '';
            if ($id === '' || $title === '') continue;
            $year = substr($entry['im:releaseDate']['label'] ?? '', 0, 4);
            // Some storefronts include the release year in the title or reuse an ID.
            $normalizedTitle = preg_replace('/\s*\(' . preg_quote($year, '/') . '\)\s*$/u', '', $title);
            $release = strtolower(trim(str_replace('’', "'", $normalizedTitle))) . '|' . $year;
            if (isset($seenIds[$id])) continue;
            $seenIds[$id] = true;
            if (isset($films[$release])) continue;
            $images = $entry['im:image'] ?? [];
            $films[$release] = [
                'id' => 'apple-' . $id,
                'title' => $title,
                'year' => $year,
                'tags' => [$entry['category']['attributes']['label'] ?? 'Other'],
                'description' => $entry['summary']['label'] ?? '',
                'poster' => $images ? end($images)['label'] : '',
                'url' => $entry['id']['label'],
            ];
        }
    }
    if (!$films) fail(503, 'The film catalog is unavailable. Try again.');
    return [
        'source' => 'Apple',
        'films' => array_values(array_filter($films, fn($film) => $query === '' || stripos($film['title'], $query) !== false)),
    ];
}
