<?php
function remoteJson(string $url, array $headers = []): array
{
    $h = curl_init($url);
    curl_setopt_array($h, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 9,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 3,
        CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS,
    ]);
    $body = curl_exec($h);
    $ok = curl_getinfo($h, CURLINFO_RESPONSE_CODE) === 200;
    $data = $body ? json_decode($body,true) : null;
    if (!$ok || !is_array($data)) {
        fail(503, 'CATALOG', 'The film catalog is unavailable. Try again.');
    }
    return $data;
}
const CINEMETA = 'https://v3-cinemeta.strem.io';
const FILM_GENRES = [
    'Action',
    'Adventure',
    'Animation',
    'Biography',
    'Comedy',
    'Crime',
    'Documentary',
    'Drama',
    'Family',
    'Fantasy',
    'History',
    'Horror',
    'Mystery',
    'Romance',
    'Sci-Fi',
    'Sport',
    'Thriller',
    'War',
    'Western',
];

function fetchCatalog(string $query, string $genre, int $skip): array
{
    $options = ['search' => $query, 'genre' => $genre, 'skip' => $skip];
    $extra = http_build_query(array_filter($options, fn($v) => $v !== '' && $v !== 0), '', '&', PHP_QUERY_RFC3986);
    $payload = remoteJson(CINEMETA . '/catalog/movie/top' . ($extra ? '/' . $extra : '') . '.json');
    if (!is_array($payload['metas'] ?? null)) {
        fail(503,'CATALOG','Unexpected catalog response.');
    }
    $rows = $payload['metas'];
    $films = [];
    foreach ($rows as $row) {
        $id = $row['id'] ?? '';
        if (!is_string($id) || !preg_match('/^tt\d+$/D', $id) || !is_string($row['name'] ?? null) || empty($row['name'])) {
            continue;
        }
        $films[$id] = [
            'id' => $id,
            'title' => $row['name'],
            'year' => $row['releaseInfo'] ?? '',
            'tags' => $row['genres'] ?? ($row['genre'] ?? []),
            'description' => $row['description'] ?? '',
            'poster' => is_string($row['poster'] ?? null) ? $row['poster'] : '',
        ];
    }
    if (!$films && ($rows || ($query === '' && $genre === '' && $skip === 0))) {
        fail(503,'CATALOG','No usable movie data returned.');
    }
    // Search previews may omit genres, description, or year. Resolve those films in parallel.
    $missing = array_filter(
        $films,
        fn($film) => !$film['tags'] || $film['description'] === '' || $film['year'] === '',
    );
    if ($missing) {
        $multi = curl_multi_init();
        $requests = [];
        foreach (array_slice($missing, 0, 8, true) as $id => $film) {
            $request = curl_init(CINEMETA . '/meta/movie/' . $id . '.json');
            curl_setopt_array($request, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 5]);
            curl_multi_add_handle($multi, $request);
            $requests[$id] = $request;
        }
        do {
            $status = curl_multi_exec($multi, $running);
            if ($running && $status === CURLM_OK && curl_multi_select($multi) === -1) {
                usleep(10000);
            }
        } while ($running && $status === CURLM_OK);
        foreach ($requests as $id => $request) {
            if (curl_getinfo($request, CURLINFO_RESPONSE_CODE) === 200) {
                $meta = json_decode(curl_multi_getcontent($request), true)['meta'] ?? [];
                if (empty($films[$id]['tags'])) {
                    $films[$id]['tags'] = $meta['genres'] ?? ($meta['genre'] ?? []);
                }
                if ($films[$id]['description'] === '' && !empty($meta['description'])) {
                    $films[$id]['description'] = $meta['description'];
                }
                if ($films[$id]['year'] === '' && !empty($meta['releaseInfo'])) {
                    $films[$id]['year'] = $meta['releaseInfo'];
                }
            }
            curl_multi_remove_handle($multi, $request);
        }
        curl_multi_close($multi);
    }
    foreach ($films as $id => $film) {
        $films[$id]['tags'] = array_values(array_filter((array) $film['tags'], 'is_string'));
        if (!str_starts_with($film['poster'], 'https://')) {
            $films[$id]['poster'] = '';
        }
    }
    if ($genre !== '') {
        $films = array_filter($films, fn($film) => in_array($genre, $film['tags'], true));
    }
    // Catalog offsets advance in batches of 50 even when individual rows are omitted.
    return [
        'genres' => FILM_GENRES,
        'films' => array_values($films),
        'next' => $query === '' && $rows && $skip < 10000 ? $skip + 50 : null,
    ];
}

/** Used only in explicit demo mode or when no saved results match during an outage. */
function localPage(string $query, string $genre, int $skip, string $source): array
{
    $films = require __DIR__.'/demo.php';
    $matches = array_filter($films, fn($f) =>
        (!$genre || in_array($genre,$f['tags'],true)) && stripos($f['title'],$query) !== false
    );
    return ['genres'=>FILM_GENRES,'films'=>$skip ? [] : array_values($matches),'next'=>null,'source'=>$source];
}

/** Cache successful responses only. Never replace real search results with sample films. */
function primaryPage(string $query, string $genre, int $skip, ?callable $fetch = null): array
{
    if ($genre !== '' && !in_array($genre,FILM_GENRES,true)) {
        fail(422,'GENRE','Unknown genre.');
    }
    if (getenv('DEMO_CATALOG') === '1') return localPage($query,$genre,$skip,'demo');

    $digest = hash('sha256',json_encode([$query,$genre,$skip]));
    $hit = sql('SELECT payload,expires FROM catalog_cache WHERE digest=? AND expires>UNIX_TIMESTAMP()-604800',[$digest])->fetch(PDO::FETCH_ASSOC);
    $saved = $hit ? json_decode($hit['payload'],true) : null;
    if ($saved && $hit['expires'] > time()) {
        return ['source'=>'cache'] + $saved;
    }

    $fetch ??= 'fetchCatalog';
    // Retry transient failures only. Writes such as votes and draws are never replayed.
    for ($attempt=0; $attempt<2; $attempt++) {
        try {
            $result = $fetch($query,$genre,$skip);
            sql('DELETE FROM catalog_cache WHERE expires<=UNIX_TIMESTAMP()-604800');
            sql('REPLACE INTO catalog_cache VALUES(?,?,UNIX_TIMESTAMP()+3600)',[$digest,json_encode($result)]);
            return ['source'=>'live'] + $result;
        } catch (ApiError $e) {
            if ($e->getCode() !== 503) throw $e;
            if (!$attempt && !$saved && $query === '' && !$skip) break;
            if ($saved) return ['source'=>'stale'] + $saved;
            if (!$attempt) usleep(random_int(200000,400000));
        }
    }
    return localPage($query,$genre,$skip,'fallback');
}

// One small public collection backs both the Ghibli tab and the automatic failover.
function ghibliPage(string $query, string $genre, ?callable $fetch=null): array
{
    $digest = hash('sha256','ghibli:films:v1');
    $hit = sql('SELECT payload,expires FROM catalog_cache WHERE digest=? AND expires>UNIX_TIMESTAMP()-604800',[$digest])->fetch(PDO::FETCH_ASSOC);
    $films = $hit ? json_decode($hit['payload'],true) : [];
    $source = 'ghibli-cache';
    if (!$films || $hit['expires'] <= time()) {
        try {
            $fetch ??= 'remoteJson';
            $rows = $fetch('https://ghibliapi.vercel.app/films');
            $fresh = [];
            foreach ($rows as $row) {
                if (!is_array($row) || !is_string($row['title'] ?? null)
                    || !preg_match('/^[a-f0-9-]{36}$/D',(string)($row['id'] ?? ''))) continue;
                $image = (string)($row['image'] ?? '');
                $fresh[] = [
                    'id'=>'ghibli-'.$row['id'],
                    'title'=>$row['title'],
                    'year'=>(string)($row['release_date'] ?? ''),
                    'tags'=>['Animation'],
                    'poster'=>str_starts_with($image,'https://image.tmdb.org/') ? $image : '',
                    'description'=>(string)($row['description'] ?? '')
                ];
            }
            if (!$fresh) fail(503,'CATALOG','Ghibli service unavailable.');
            sql('REPLACE INTO catalog_cache VALUES(?,?,UNIX_TIMESTAMP()+3600)',[$digest,json_encode($fresh)]);
            $films=$fresh;
            $source='ghibli-live';
        } catch (ApiError $e) {
            if (!$films) throw $e;
            $source='ghibli-stale';
        }
    }
    $matches=array_filter($films,fn($f)=>stripos($f['title'],$query)!==false &&
        (!$genre || in_array($genre,$f['tags'],true)));
    return ['source'=>$source,'films'=>array_values($matches),'genres'=>['Animation'],'next'=>null];
}

function catalog(string $query, string $genre, int $skip, bool $ghibli=false): array
{
    if (getenv('DEMO_CATALOG') === '1') return primaryPage($query,$genre,$skip);
    if ($ghibli && !in_array($genre,['','Animation'],true)) fail(422,'GENRE','Unknown genre.');
    if (!$ghibli) {
        $page = primaryPage($query,$genre,$skip);
        if ($page['source'] !== 'fallback' || $skip || !in_array($genre,['','Animation'],true)) return $page;
    }
    try {
        $second = ghibliPage($query,$genre);
        if ($ghibli || $second['films'] || !$page['films']) {
            if (!$ghibli) $second['genres'] = FILM_GENRES;
            return $second;
        }
    } catch (ApiError $e) {
        if ($e->getCode() !== 503) throw $e;
    }
    return $ghibli ? localPage($query,$genre,0,'fallback') : $page;
}
