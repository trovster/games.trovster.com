<?php

declare(strict_types=1);

use App\Support\GameStyle;
use App\Support\Screenshots;
use App\Support\Summary;
use TightenCo\Jigsaw\PageVariable;

return [
    'production' => false,
    'baseUrl' => '',
    'language' => 'en',

    'title' => 'AI-Built Games',
    'description' => 'AI-Built Games, playable in the browser.',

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

            'style' => static fn (PageVariable $game): string => GameStyle::fromColours($game->colours),
            'screenshotList' => static fn (PageVariable $game): array => Screenshots::normalise($game->screenshots),
            'metaTitle' => static fn (PageVariable $game): string => "“{$game->title}” a game by {$game->author}",
            'metaDescription' => static fn (PageVariable $game): string => Summary::fromHtml($game->getContent()),
        ],
    ],
];
