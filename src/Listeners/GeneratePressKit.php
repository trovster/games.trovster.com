<?php

declare(strict_types=1);

namespace App\Listeners;

use PharData;
use TightenCo\Jigsaw\Jigsaw;

/** Tiny Tarmac's press kit in one file, without its films, which are bigger than the rest of it put together. */
final class GeneratePressKit
{
    public function handle(Jigsaw $jigsaw): void
    {
        $kit = $jigsaw->getDestinationPath() . '/press-kit';

        new PharData("{$kit}/tiny-tarmac-press-kit.zip")->buildFromDirectory("{$kit}/tiny-tarmac", '~/(logos|big-red|artwork|wallpapers)/[^/.]~');
    }
}
