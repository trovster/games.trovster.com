<?php

declare(strict_types=1);

namespace App\Listeners;

use TightenCo\Jigsaw\Jigsaw;

/** Keep old links to games working after their pages move into a series. */
final class GenerateGameRedirects
{
    public function handle(Jigsaw $jigsaw): void
    {
        foreach ($jigsaw->getCollection('games') as $game) {
            $slug = $game->getFilename();
            $path = trim((string) $game->getPath(), '/');

            // The original Tiny Tarmac address is now the series landing page.
            if ($path === $slug || $slug === 'tiny-tarmac') {
                continue;
            }

            $directory = $jigsaw->getDestinationPath() . '/' . $slug;
            $url = htmlspecialchars((string) $game->getUrl(), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            mkdir($directory, 0755, true);
            file_put_contents($directory . '/index.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=' . $url . '"><link rel="canonical" href="' . $url . '"><title>Page moved</title></head><body><p>This game has moved. <a href="' . $url . '">Continue to the game</a>.</p></body></html>');
        }
    }
}
