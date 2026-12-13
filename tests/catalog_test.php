<?php
// Run only on the isolated test DB. No external network calls are made.
require __DIR__.'/../server/bootstrap.php';
require __DIR__.'/../server/catalog.php';
putenv('DEMO_CATALOG=0');
function check(bool $ok): void {
    if (!$ok) throw new Exception('Catalog recovery failed');
}
$query = 'qa'.bin2hex(random_bytes(8));
$hash = hash('sha256',json_encode([$query,'',0]));
$down = fn()=>fail(503,'CATALOG','Simulated outage');
$tries = 0;
$live = function () use (&$tries,$down) {
    if (++$tries === 1) $down();
    return ['genres'=>FILM_GENRES,'films'=>[['id'=>'tt123','title'=>'Cache test']],'next'=>null];
};
db()->beginTransaction();
try {
    check(primaryPage($query,'',0,$down)['source']==='fallback');
    check(primaryPage($query,'',0,$live)['source']==='live' && $tries===2);
    check(primaryPage($query,'',0,$down)['source']==='cache');
    sql('UPDATE catalog_cache SET expires=UNIX_TIMESTAMP()-1 WHERE digest=?',[$hash]);
    $stale=primaryPage($query,'',0,$down);
    check($stale['source']==='stale' && $stale['films'][0]['id']==='tt123');
    check(primaryPage($query,'',0,$live)['source']==='live');
    check(primaryPage($query,'',0,$down)['source']==='cache');
} finally {
    db()->rollBack();
}
echo "6 catalog checks passed\n";
