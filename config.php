<?php

declare(strict_types=1);

use App\Support\GameStyle;
use App\Support\Screenshots;
use App\Support\Summary;
use Illuminate\Support\Str;
use TightenCo\Jigsaw\PageVariable;

return [
    'production' => false,
    /* Locally, the site's own URL from `.env`, so share images and canonical links are full URLs as they are live. */
    'baseUrl' => rtrim((string) getenv('APP_URL'), '/'),
    'language' => 'en',

    'title' => 'AI-Built Games',
    'description' => 'Small, fun games – playable in the browser.',

    'author' => 'Trevor Morris',
    'siteName' => 'Trevor Morris',
    'handle' => 'trovster',
    'fediverse' => '@trovster@mastodon.social',
    'mastodon' => 'https://mastodon.social/@trovster',
    'mainUrl' => 'https://www.trovster.com',

    'build' => [
        'views' => 'resources/views',
    ],

    'collections' => [
        'games' => [
            'path' => '{-filename}',
            'extends' => 'layouts.game',
            'sort' => 'order',
            'filter' => static fn (PageVariable $game): bool => $game->enabled === true,

            'style' => static fn (PageVariable $game): string => trim(GameStyle::fromColours($game->colours) . ' ' . GameStyle::logoScale($game->logoScale)),
            /* The cards' artwork: the 600 and 1200 pixel copies beside the 2400 pixel `artwork.webp`, e.g. `artwork-600.webp`. */
            'artworkSrcset' => static fn (PageVariable $game): string => collect([600, 1200])
                ->map(static fn (int $width): string => url(Str::replaceLast('.', "-{$width}.", $game->artwork)) . " {$width}w")
                ->push(url($game->artwork) . ' 2400w')
                ->implode(', '),
            'screenshotList' => static fn (PageVariable $game): array => Screenshots::normalise($game->screenshots),
            'metaTitle' => static fn (PageVariable $game): string => "“{$game->title}” a game by {$game->author}",
            'metaDescription' => static fn (PageVariable $game): string => Summary::fromHtml($game->getContent()),
        ],
    ],
];
