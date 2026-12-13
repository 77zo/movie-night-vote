<?php
declare(strict_types=1);

/** Only candidates with a positive maximum can win, independent of display order. */
function ballotLeaders(array $rows): array
{
    $best = 0;
    $leaders = [];
    foreach ($rows as $row) {
        $votes = (int) $row['total'];
        if ($votes > $best) {
            $best = $votes;
            $leaders = [];
        }
        if ($votes > 0 && $votes === $best) {
            $leaders[] = $row;
        }
    }
    return $leaders;
}
