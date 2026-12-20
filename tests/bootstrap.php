<?php

declare(strict_types=1);

require __DIR__ . '/../vendor/autoload.php';

/*
 * The feature tests read the built site, so build the `testing` environment once.
 * Its pages link to the Vite manifest, so run `npm run build` first.
 */
if (! is_file(__DIR__ . '/../source/assets/build/manifest.json')) {
    fwrite(STDERR, "Run `npm run build` first: the build needs the Vite manifest.\n");

    exit(1);
}

passthru(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg(__DIR__ . '/../vendor/bin/jigsaw') . ' build testing --quiet', $status);

if ($status !== 0) {
    fwrite(STDERR, "The testing build failed.\n");

    exit($status);
}
