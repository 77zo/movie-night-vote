<?php
// Optional CLI check before sharing a temporary link. No accounts or rooms are created.
if (PHP_SAPI !== 'cli') exit(1);
require __DIR__.'/bootstrap.php';
require __DIR__.'/catalog.php';
sql('SELECT 1 FROM room_blocks LIMIT 1');
sql('SELECT auth_version FROM users LIMIT 1');
sql('SELECT voting_ends_at FROM rooms LIMIT 1');
$available = false;
foreach ([true,false] as $ghibli) {
    $page = catalog('','',0,$ghibli);
    printf("%s: %s (%d films)\n", $ghibli?'Studio Ghibli':'Automatic', $page['source'], count($page['films']));
    if (in_array($page['source'],['ghibli-live','ghibli-cache','live','cache'],true)) $available = true;
}
if (!$available) fwrite(STDERR,"No recent external results. Check your network and try again before presenting.\n");
