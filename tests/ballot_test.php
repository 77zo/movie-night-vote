<?php
require __DIR__ . '/../server/ballot.php';
foreach (
    [
        [[], []],
        [[0, 0], []],
        [[0, 2, 1], [1]],
        [[1, '3', 3, 2], [1, 2]],
        [[2, 1], [0]],
        [[1, 1, 1], [0, 1, 2]],
    ]
    as [$votes, $expected]
) {
    $rows = [];
    foreach ($votes as $id => $total) {
        $rows[] = compact('id', 'total');
    }
    if (array_column(ballotLeaders($rows), 'id') !== $expected) {
        throw new Exception('Incorrect leaders');
    }
}
echo "6 ballot cases passed\n";
