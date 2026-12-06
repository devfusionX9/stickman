<?php

function loadSkeletonConfig()
{
    $file = __DIR__ . '/data/skeleton.json';

    if (!file_exists($file)) {
        throw new RuntimeException('Skeleton config not found');
    }

    $json = file_get_contents($file);

    $config = json_decode($json, true);

    if (!is_array($config)) {
        throw new RuntimeException('Invalid skeleton JSON');
    }

    return $config;
}
