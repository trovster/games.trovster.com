<?php

declare(strict_types=1);

use App\Support\GameStyle;
use App\Support\Screenshots;
use App\Support\Summary;
use chillerlan\QRCode\Output\QROutputInterface;
use chillerlan\QRCode\QRCode;
use chillerlan\QRCode\QROptions;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use TightenCo\Jigsaw\PageVariable;

return [
    'production' => false,
    /* Locally, the site's own URL from `.env`, so share images and canonical links are full URLs as they are live. */
    'baseUrl' => rtrim((string) getenv('APP_URL'), '/'),
    'language' => 'en',

    'title' => 'Games by Trevor Morris',
    'description' => 'Small games. Playable in the browser. No adverts. No popups. Works offline.',

    'author' => 'Trevor Morris',
    'siteName' => 'Trevor Morris',
    'handle' => 'trovster',
    'fediverse' => '@trovster@mastodon.social',
    'mastodon' => 'https://mastodon.social/@trovster',
    'mainUrl' => 'https://www.trovster.com',

    'flatOut' => [],

    'build' => [
        'views' => 'resources/views',
    ],

    'collections' => [
        'games' => [
            'path' => static function (PageVariable $game): string {
                $slug = $game->getFilename();

                return match (true) {
                    $game->sewniverse === true => 'sewniverse/' . $slug,
                    $game->paperCraft === true => 'paper-craft/' . $slug,
                    $game->dogAndDuffer === true => 'dog-and-duffer/' . $slug,
                    str_starts_with($slug, 'tiny-tarmac') => 'tiny-tarmac/' . ($slug === 'tiny-tarmac' ? '1' : Str::after($slug, 'tiny-tarmac-')),
                    default => $slug,
                };
            },
            'extends' => 'layouts.game',
            'sort' => 'order',
            'filter' => static fn (PageVariable $game): bool => $game->enabled === true,

            'name' => static fn (PageVariable $game): string => Str::after($game->title, 'Tiny Tarmac: '),
            'anchor' => static fn (PageVariable $game): string => match (true) {
                $game->tinyTarmacArcade === true => '#arcade',
                $game->tinyTarmacFlatOut === true => '#flat-out',
                $game->tinyTarmacOffCircuit === true => '#off-the-circuit',
                $game->tinyTarmacTwoWheels === true => '#two-wheels',
                $game->name() !== $game->title && $game->tinyTarmacOriginal !== true => '#odd-jobs',
                default => '',
            },
            'introduction' => static fn (PageVariable $game): string => Str::before($game->getContent(), '<ul>')
                . '<p>' . Str::before(Str::afterLast($game->getContent(), '<li>'), '</li>') . '</p>',
            'subtitle' => static fn (PageVariable $game): string => $game->summary,
            'shortIntroduction' => static fn (PageVariable $game): string => Str::before($game->getContent(), '</p>') . '</p>',
            'style' => static fn (PageVariable $game): string => trim(GameStyle::fromColours($game->colours) . ' ' . GameStyle::logoScale($game->logoScale)),
            /* The smaller copies beside a picture, e.g. `artwork-600.webp` beside `artwork.webp`, and the picture itself if its own width is given. */
            'srcset' => static fn (PageVariable $game, string $image, array $widths, ?int $full = null): string => collect($widths)
                ->map(static fn (int $width): string => url(Str::replaceLast('.', "-{$width}.", $image)) . " {$width}w")
                ->when($full !== null, static fn (Collection $copies): Collection => $copies->push(url($image) . " {$full}w"))
                ->implode(', '),
            'artworkSrcset' => static fn (PageVariable $game): string => $game->srcset($game->artwork, [600, 1200], 2400),
            'screenshotList' => static fn (PageVariable $game): array => Screenshots::normalise($game->screenshots),
            /* A PNG data URI that opens the game, a tenth of the size of the library's SVG. In the button's colours, so `background` must be darker than `accent` to scan. */
            'qrCode' => static fn (PageVariable $game): string => new QRCode(new QROptions([
                'outputType' => QROutputInterface::GDIMAGE_PNG,
                'moduleValues' => array_map(
                    static fn (bool $dark): ?array => sscanf($dark ? $game->colours['background'] ?? '#000000' : $game->colours['accent'] ?? '#ffffff', '#%2x%2x%2x'),
                    QROutputInterface::DEFAULT_MODULE_VALUES
                ),
            ]))->render($game->url),
            'metaTitle' => static fn (PageVariable $game): string => "“{$game->title}” a game by {$game->author}",
            'metaDescription' => static fn (PageVariable $game): string => Summary::fromHtml($game->getContent()),
        ],
    ],
];
