<?php

declare(strict_types=1);

namespace Tests\Feature;

use chillerlan\QRCode\QRCode;
use PHPUnit\Framework\Attributes\Test;

final class GamesTest extends TestCase
{
    private static function assertSrcsetIsBuilt(string $srcset): void
    {
        foreach (explode(', ', $srcset) as $candidate) {
            [$url, $width] = explode(' ', $candidate);
            $size = getimagesize(self::buildPath((string) parse_url($url, PHP_URL_PATH)));

            self::assertIsArray($size, $url);
            self::assertSame((int) $width, $size[0], $url);
        }
    }

    #[Test]
    public function indexShowsTheGamesAsCardsInOrder(): void
    {
        $html = self::page('/');

        preg_match_all('/<a href="https:\/\/games\.trovster\.com\/([a-z0-9\/-]+)" class="game-card"/', $html, $matches);

        self::assertSame([
            'turbo-poly-rally',
            'backcountry-run',
            'crazy-cube-golf',
            'foxtrot',
            'peak-alpine-rush',
            'hairpin-heroes',
            'soar',
            'transporter',
            'shoebox-skatepark',
            'balloon-bonk',
            'piece-of-me',
            'nudge',
            'paper-round',
            'roll',
            'marble-arch-rivals',
            'embers',
            'wet-paint-racing',
            'neon-thread',
            'lofty',
            'rough-draft',
            'the-last-pickaxe',
            'tailhook',
            'one-step-beyond',
            'flicker',
            'kickflip-gridlock',
            'inkwing',
            'riptide',
            'nearly-home',
            'dead-orbit',
            'spoke-too-soon',
            'backyard-racer',
            'erased-memory',
            'rude-awakening',
            'george-and-the-dragon',
            'millennium-bug',
        ], $matches[1]);
        foreach ($matches[1] as $path) {
            $game = self::page($path);
            self::assertStringContainsString('<link rel="canonical" href="https://games.trovster.com/' . $path . '" />', $game);
            self::assertStringContainsString('class="game__button"', $game);
            self::assertStringContainsString('href="https://games.trovster.com/" class="game__back"', $game);
            self::assertStringContainsString('Back to all games</a>', $game);
        }
        self::assertStringContainsString('<strong>Small games.</strong> <span>Playable in the browser.</span>', $html);
        self::assertStringNotContainsString('AI-Built', $html);
        self::assertStringContainsString(
            '<a href="https://games.trovster.com/turbo-poly-rally" class="game-card" style="--game-background: #3b2a6b; --game-text: #fbf3e4; --game-accent: #ff9a1f;" data-categories="Driving,Racing,Arcade">',
            $html
        );
        self::assertStringContainsString(
            '<img src="https://games.trovster.com/img/games/turbo-poly-rally/logo.webp" alt="Turbo Poly Rally" class="game-card__logo" />',
            $html
        );
        self::assertStringContainsString(
            '<img src="https://games.trovster.com/img/games/backcountry-run/artwork.webp" srcset="https://games.trovster.com/img/games/backcountry-run/artwork-600.webp 600w, https://games.trovster.com/img/games/backcountry-run/artwork-1200.webp 1200w, https://games.trovster.com/img/games/backcountry-run/artwork.webp 2400w" sizes="(min-width: 87.5rem) calc(33.3vw - 3.3rem), (min-width: 57rem) 33rem, calc(100vw - 4rem)" alt="" />',
            $html
        );
        self::assertStringContainsString('<body id="games" style="">', $html);
        self::assertStringContainsString('<title>Games by Trevor Morris</title>', $html);
        self::assertStringContainsString('<link rel="canonical" href="https://games.trovster.com" />', $html);
        self::assertStringContainsString('<meta property="og:image" content="https://games.trovster.com/og-image.webp" />', $html);
        self::assertStringContainsString('<meta property="og:image:width" content="1200" />', $html);
        self::assertStringContainsString('<meta name="twitter:card" content="summary_large_image" />', $html);
    }

    /** Every game has at least one category, so none disappears from all but "All". */
    #[Test]
    public function indexFiltersTheGamesByCategory(): void
    {
        $html = self::page('/');

        preg_match_all('/class="game-card" [^>]*data-categories="([^"]+)"/', $html, $games);
        preg_match_all('/<input type="radio" name="category" value="([^"]*)"/', $html, $filters);

        self::assertCount(substr_count($html, 'class="game-card"'), $games[1]);
        self::assertSame(['', 'Driving', 'Racing', 'Arcade', 'Relaxing', 'Sports', 'Puzzle', 'Scary'], $filters[1]);
        self::assertSame(array_values(array_unique(explode(',', implode(',', $games[1])))), array_slice($filters[1], 1));
    }

    #[Test]
    public function homeIntroducesEachSeriesAndLinksToItsLandingPage(): void
    {
        $home = self::page('/');
        $series = [
            'paper-craft' => ['Paper Craft', ['whoosh', 'crumple-zone', 'flick', 'drift', 'lantern', 'paper-zoo']],
            'tiny-tarmac' => ['Tiny Tarmac', ['1', '2', '3', 'escape', 'airport', 'movie', 'circus', 'harbour', 'farm', 'snow', 'construction', 'garbage', 'moon', 'dinosaur-park', 'stack-and-send', 'night-sort', 'weak-bridge', 'return-to-sender', 'kerb-appeal', 'open-wheels', 'silent-running', 'heavy-traffic', 'mud-scramble', 'loose-ends', 'beyond-the-map', 'quick-off-the-mark', 'crush-hour', 'knee-down', 'big-air', 'full-lock', 'pizza', 'moving-house', 'ice-cream', 'fire', 'wedding']],
            'dog-and-duffer' => ['The Dog &amp; Duffer', ['puck-around', 'pot-luck', 'shove-it', 'table-manners', 'nine-lives', 'board-stupid']],
            'sewniverse' => ['The Sewniverse', ['rocket-hop', 'bobble-up', 'cosmic-stitch', 'patch-dash', 'button-fling']],
        ];

        // The series come straight after the introduction, before the rest of the games.
        self::assertMatchesRegularExpression('/games__summary--intro.*class="series-features".*class="games__filter"/s', $home);

        foreach ($series as $slug => [$name, $games]) {
            self::assertStringContainsString('id="' . $slug . '" class="series-feature', $home);
            self::assertStringContainsString('id="' . $slug . '-title"><a href="https://games.trovster.com/' . $slug . '" tabindex="-1"><img', $home);
            self::assertStringContainsString('href="https://games.trovster.com/' . $slug . '">Explore ' . $name, $home);
            self::assertStringContainsString('alt="' . $name . '"', $home);
            $landing = self::page('/' . $slug);
            self::assertStringContainsString('<h1', $landing);
            self::assertStringContainsString('<h1 class="game__logo game__logo--series"><img src="https://games.trovster.com/img/' . $slug . '/', $landing);
            self::assertStringContainsString('<img src="https://games.trovster.com/img/' . $slug . '/artwork.webp" srcset="https://games.trovster.com/img/' . $slug . '/artwork-600.webp 600w,', $landing);

            foreach (['artwork-600' => [600, 300], 'artwork-1200' => [1200, 600], 'artwork' => [2400, 1200]] as $file => $size) {
                self::assertSame($size, array_slice(getimagesize(self::buildPath('img/' . $slug . '/' . $file . '.webp')) ?: [], 0, 2));
            }

            self::assertStringContainsString('<a href="https://games.trovster.com/" class="game__back">', $landing);
            self::assertStringContainsString('Back to all games</a>', $landing);
            if ($slug !== 'tiny-tarmac') {
                self::assertStringContainsString('id="' . $slug . '-title" class="title">' . $name . '</h2>', $landing);
                self::assertSame(count($games), substr_count($landing, '<article class="series-game">'));
                self::assertSame(count($games), substr_count($landing, 'class="series-game__summary"'));
                self::assertStringContainsString('width="128" height="128"', $landing);
            }
            foreach ($games as $game) {
                $url = 'https://games.trovster.com/' . $slug . '/' . $game;
                self::assertStringNotContainsString('href="' . $url . '"', $home);
                self::assertStringContainsString('href="' . $url . '"', $landing);
                $gamePage = self::page('/' . $slug . '/' . $game);
                self::assertStringContainsString('<link rel="canonical" href="' . $url . '" />', $gamePage);
                self::assertStringContainsString('href="https://games.trovster.com/' . $slug . '" class="game__back"', $gamePage);
            }
        }

        foreach (['paper-craft', 'dog-and-duffer', 'sewniverse'] as $slug) {
            $landing = self::page('/' . $slug);
            self::assertStringContainsString('/img/' . $slug . '/logo.webp', $landing);
            self::assertFileExists(self::buildPath('img/' . $slug . '/logo.webp'));
        }
    }

    /** The introduction's numbers add up, and each series' box has the same number of games as its page. */
    #[Test]
    public function homeCountsTheGames(): void
    {
        $home = self::page('/');
        $total = 0;

        foreach (['paper-craft', 'tiny-tarmac', 'dog-and-duffer', 'sewniverse'] as $slug) {
            $count = substr_count(self::page('/' . $slug), $slug === 'tiny-tarmac' ? 'class="game-card"' : '<article class="series-game">');
            self::assertSame(1, preg_match('/id="' . $slug . '" class="series-feature.*?class="series-feature__count">(\d+) games</s', $home, $matches), $slug);
            self::assertSame($count, (int) $matches[1], $slug);
            $total += $count;
        }

        $others = substr_count($home, 'class="game-card"');
        self::assertSame(1, preg_match('/There are now (\d+) of them\..*?with\s+(\d+) games between them.*?The other (\d+) are one-off/s', $home, $matches));
        self::assertSame([$total + $others, $total, $others], array_map(intval(...), array_slice($matches, 1)));
    }

    #[Test]
    public function seriesAndGamePagesHaveTheSameBackToTopControl(): void
    {
        foreach (['/paper-craft', '/dog-and-duffer', '/sewniverse', '/tiny-tarmac', '/tiny-tarmac/1', '/tiny-tarmac/prints', '/tiny-tarmac/press-kit'] as $path) {
            $html = self::page($path);
            self::assertSame(1, substr_count($html, 'class="games__top" aria-label="Back to top"'), $path);
        }
    }

    /** Each has a title, a description and a share image of its own, with the large card. */
    #[Test]
    public function seriesPagesDescribeThemselves(): void
    {
        $descriptions = [];

        foreach (['paper-craft' => 'Paper Craft', 'tiny-tarmac' => 'Tiny Tarmac', 'dog-and-duffer' => 'The Dog &amp; Duffer', 'sewniverse' => 'The Sewniverse'] as $slug => $name) {
            $head = (string) strstr(self::page('/' . $slug), '</head>', true);
            $image = 'img/' . $slug . '/og-image.jpg';

            self::assertStringContainsString('<title>' . $name . ' | Games by Trevor Morris</title>', $head);
            self::assertStringContainsString('<meta property="og:title" content="' . $name . ' | Games by Trevor Morris" />', $head);
            self::assertStringContainsString('<link rel="canonical" href="https://games.trovster.com/' . $slug . '" />', $head);
            self::assertStringContainsString('<meta property="og:image" content="https://games.trovster.com/' . $image . '" />', $head);
            self::assertStringContainsString('<meta property="og:image:type" content="image/jpeg" />', $head);
            self::assertStringContainsString('<meta name="twitter:card" content="summary_large_image" />', $head);
            self::assertSame([1200, 630], array_slice(getimagesize(self::buildPath($image)) ?: [], 0, 2));

            self::assertSame(1, preg_match('/<meta name="description" content="([^"]{70,160})" \/>/', $head, $description), $slug);
            $descriptions[] = $description[1];
        }

        self::assertCount(4, array_unique($descriptions));
    }

    /** The logos share their lettering, which only stays in the same place from one game to the next if none is trimmed on its own. */
    #[Test]
    public function flatOutLogosAreAllTheSameSize(): void
    {
        foreach (['kerb-appeal', 'heavy-traffic', 'mud-scramble', 'quick-off-the-mark', 'open-wheels', 'loose-ends', 'beyond-the-map', 'silent-running', 'crush-hour'] as $game) {
            self::assertSame([1200, 706], array_slice((array) getimagesize(dirname(__DIR__, 2) . "/source/img/games/tiny-tarmac-{$game}/logo.webp"), 0, 2), $game);
        }

        // Two Wheels' are a little taller, because the riders are.
        foreach (['knee-down', 'big-air', 'full-lock'] as $game) {
            self::assertSame([1200, 759], array_slice((array) getimagesize(dirname(__DIR__, 2) . "/source/img/games/tiny-tarmac-{$game}/logo.webp"), 0, 2), $game);
        }
    }

    #[Test]
    public function sixGameCollectionsHaveSixIconsInTheirOwnRow(): void
    {
        foreach (['paper-craft', 'dog-and-duffer'] as $slug) {
            $html = self::page('/' . $slug);
            self::assertSame(1, preg_match('/<ul class="games__icons games__icons--six"[^>]*>(.*?)<\/ul>/s', $html, $icons), $slug);
            self::assertSame(6, substr_count($icons[1], '<li>'), $slug);
        }

        self::assertStringNotContainsString('games__icons--six', self::page('/sewniverse'));
    }

    #[Test]
    public function paperCraftLandingKeepsItsToysAndNewspapers(): void
    {
        $html = self::page('/paper-craft');
        foreach (['ball', 'plane', 'boat', 'lantern'] as $toy) {
            self::assertStringContainsString('class="paper-toys__' . $toy . '"', $html);
        }
        foreach (['whoosh', 'crumple-zone', 'flick', 'drift', 'lantern', 'paper-zoo'] as $game) {
            self::assertStringContainsString('popovertarget="newspaper-' . $game . '"', $html);
            self::assertStringContainsString('id="newspaper-' . $game . '"', $html);
        }
        self::assertStringContainsString('<section class="newspapers" aria-labelledby="paper-craft-newspapers">', $html);
        self::assertStringNotContainsString('<details class="newspapers"', $html);
    }

    #[Test]
    public function pubLandingKeepsItsSwingingSign(): void
    {
        $html = self::page('/dog-and-duffer');
        self::assertStringContainsString('class="pub-sign"', $html);
        self::assertSame([1000, 1290], array_slice(getimagesize(self::buildPath('img/dog-and-duffer/bracket.webp')) ?: [], 0, 2));
        self::assertSame([1000, 1290], array_slice(getimagesize(self::buildPath('img/dog-and-duffer/board.webp')) ?: [], 0, 2));
    }

    #[Test]
    public function sewniverseLandingKeepsItsCharacters(): void
    {
        $html = self::page('/sewniverse');
        $source = dirname(__DIR__, 2) . '/source';
        preg_match_all('/data-character="([a-z]+)"/', $html, $characters);
        self::assertSame(['thimble', 'bob', 'denim', 'patch', 'scraps', 'needle', 'pom', 'tuft', 'mitten', 'cross', 'earth', 'mars', 'jupiter', 'venus'], $characters[1]);
        self::assertStringContainsString('class="felt-rocket"', $html);
        self::assertSame(getimagesize("{$source}/img/sewniverse/rocket.webp"), getimagesize("{$source}/img/sewniverse/rocket-flying.webp")); // one takes the other's place
        self::assertStringContainsString('<section class="characters" aria-labelledby="sewniverse-characters">', $html);
        self::assertStringNotContainsString('<details class="characters"', $html);
        foreach ($characters[1] as $character) {
            self::assertFileExists("{$source}/img/characters/{$character}.webp");
            self::assertTrue(is_file("{$source}/models/{$character}.glb") || is_file("{$source}/img/fabrics/{$character}_h.webp"), $character);
        }
    }

    #[Test]
    public function ogImage(): void
    {
        $size = getimagesize(self::buildPath('og-image.webp'));

        self::assertIsArray($size);
        self::assertSame([1200, 630], [$size[0], $size[1]]);
        self::assertSame('image/webp', $size['mime']);
    }

    #[Test]
    public function showUsesTheGameColoursAndLinks(): void
    {
        $html = self::page('/backcountry-run');

        self::assertStringContainsString('<title>“Backcountry Run” a game by Trevor Morris</title>', $html);
        self::assertStringContainsString(
            '<body id="games" style="--game-background: #192e2c; --game-text: #f5f0da; --game-accent: #ffb52e;">',
            $html
        );
        self::assertStringContainsString(
            '<meta property="og:image" content="https://games.trovster.com/img/games/backcountry-run/og-image.jpg" />',
            $html
        );
        self::assertStringContainsString('<meta name="twitter:card" content="summary" />', $html);
        self::assertStringContainsString('<link rel="canonical" href="https://games.trovster.com/backcountry-run" />', $html);
        self::assertStringContainsString('<img src="https://games.trovster.com/img/games/backcountry-run/logo.webp" alt="Backcountry Run" />', $html);
        self::assertStringContainsString(
            'srcset="https://games.trovster.com/img/games/backcountry-run/artwork-600.webp 600w, https://games.trovster.com/img/games/backcountry-run/artwork-1200.webp 1200w, https://games.trovster.com/img/games/backcountry-run/artwork.webp 2400w" sizes="max(100vw, 48rem)" alt="" class="game__artwork" />',
            $html
        );
        self::assertStringContainsString('<h2 class="title">Backcountry Run</h2>', $html);
        self::assertStringContainsString('<p class="tagline">An Open-World Driving Experience.</p>', $html);
        self::assertStringContainsString('<meta name="description" content="An open-world buggy game:', $html);
        self::assertStringContainsString('<a href="https://backcountry-run.games.trovster.com" rel="external" class="game__button">', $html);
        self::assertMatchesRegularExpression('/class="game__button">\s*<svg\b[^>]*>.*?<\/svg>\s*Play the Game/s', $html);
        self::assertStringContainsString('Play the Game', $html);
        self::assertStringContainsString('<a href="https://github.com/trovster/backcountry-run" rel="external" class="game__code">', $html);
        self::assertStringContainsString('View the code', $html);
        self::assertStringContainsString('aria-label="Screenshot 1 of 6"', $html);
        self::assertStringContainsString('<img src="https://games.trovster.com/img/games/backcountry-run/screenshot-1.webp" alt="The Backcountry Run opening screen', $html);
    }

    #[Test]
    public function tinyTarmacLandingShowsOriginalsAndAllOtherGroups(): void
    {
        $html = self::page('/tiny-tarmac');
        $kerbAppeal = self::page('/tiny-tarmac/kerb-appeal');
        self::assertStringContainsString('class="game__logo game__logo--left"', $kerbAppeal);
        self::assertStringContainsString('<h2 class="title">Kerb Appeal</h2>', $kerbAppeal);
        self::assertStringContainsString('<p class="tagline">A Closed-Road City Racing Game.</p>', $kerbAppeal);
        self::assertSame(15, substr_count($html, 'class="series-game"')); // four originals, three that are off the circuit, three on two wheels, three at sea and two in the air, each with its own words
        foreach (['/1', '/2', '/3', '/airport', '/movie', '/weak-bridge', '/kerb-appeal', '/heavy-traffic', '/mud-scramble', '/quick-off-the-mark', '/open-wheels', '/loose-ends', '/beyond-the-map', '/escape', '/dinosaur-park', '/silent-running', '/crush-hour', '/knee-down', '/big-air', '/full-lock'] as $slug) {
            self::assertStringContainsString('href="https://games.trovster.com/tiny-tarmac' . $slug . '"', $html);
        }
        foreach (['Odd Jobs', 'The Arcade', 'Flat Out', 'Loose Ends', 'Off the Circuit', '<h3>Beyond the Map</h3>', '<h3>Quick Off the Mark</h3>', '<h3>Crush Hour</h3>', 'Two Wheels', '<h3>Knee Down</h3>', '<h3>Big Air</h3>', '<h3>Full Lock</h3>'] as $heading) {
            self::assertStringContainsString($heading, $html);
        }
        self::assertStringNotContainsString('href="#two-wheels"', $html); // no card at the top: it's part of Flat Out

        // Every game is counted on one of the cards at the top.
        preg_match_all('/<small>(\d+) games?<\/small>/', $html, $counts);
        self::assertSame(['4', '15', '4', '12', '3', '2'], $counts[1]);
        self::assertStringContainsString('Now there are ' . array_sum($counts[1]) . ' games', $html);

        self::assertSame(3, substr_count($html, 'data-model="https://games.trovster.com/models/truck.glb"'));
        self::assertSame(1, substr_count($html, 'data-cars="https://games.trovster.com/models/flat-out.glb"'));
        self::assertSame(1, substr_count($html, 'data-model="https://games.trovster.com/models/parcels.glb"'));
        self::assertSame(1, substr_count($html, 'data-model="https://games.trovster.com/models/boats.glb"'));
        self::assertSame(1, substr_count($html, 'data-model="https://games.trovster.com/models/plane.glb"'));
        foreach (['truck', 'flat-out', 'parcels', 'boats', 'plane'] as $model) {
            self::assertFileExists(self::buildPath("models/{$model}.glb"));
        }
        self::assertMatchesRegularExpression('/data-character="truck" data-name="Big Red"[^>]* data-spin/', $html);
        self::assertStringContainsString('data-models="https://games.trovster.com/models"', $html);
        self::assertFileExists(self::buildPath('img/characters/truck.webp'));

        // Flat Out's introduction has a word about each of its races.
        self::assertSame(1, preg_match('/<section id="flat-out".*?<div class="games__grid">/s', $html, $introduction));
        foreach (['Kerb Appeal', 'Open Wheels', 'Silent Running', 'Heavy Traffic', 'Mud Scramble', 'Loose Ends'] as $race) {
            self::assertMatchesRegularExpression('/<p>[^<]*' . str_replace(' ', '\s+', $race) . '/', $introduction[0]);
        }

        // The introduction links to each group, with a divider of its own before all but Odd Jobs.
        preg_match_all('/<a href="#([a-z-]+)" style="--section|class="(truck[a-z -]*)"|<section id="([a-z-]+)"/', $html, $matches);
        self::assertSame(
            ['originals', 'odd-jobs', 'arcade', 'flat-out', 'tiny-tide', 'tiny-turbulence', 'truck', 'originals', 'odd-jobs', 'truck truck--belt', 'arcade', 'truck truck--race', 'flat-out', 'off-the-circuit', 'two-wheels', 'truck truck--boats', 'tiny-tide', 'truck truck--plane', 'tiny-turbulence', 'truck', 'press-kit'],
            array_map(fn (int $i): string => $matches[1][$i] . $matches[2][$i] . $matches[3][$i], array_keys($matches[0])),
        );
    }

    /** The boats have a section of their own, and addresses of their own. */
    #[Test]
    public function tinyTarmacLandingLinksToTheTinyTideGames(): void
    {
        self::assertSame(1, preg_match('/<section id="tiny-tide".*?<\/section>/s', self::page('/tiny-tarmac'), $section));
        self::assertStringNotContainsString('Coming soon', $section[0]);

        foreach (['tiny-tide', 'tiny-tide-2', 'tiny-tide-3'] as $game) {
            self::assertStringContainsString('<a href="https://games.trovster.com/' . $game . '" class="game-card"', $section[0]);
            self::assertStringContainsString("/img/games/{$game}/icon.webp", $section[0]);
            self::assertFileExists(self::buildPath("img/games/{$game}/icon.webp"));
            self::assertStringNotContainsString('href="https://games.trovster.com/' . $game . '"', self::page('/'));
            $html = self::page('/' . $game);
            self::assertStringContainsString('href="https://games.trovster.com/tiny-tarmac#tiny-tide" class="game__back"', $html);
            self::assertStringContainsString('href="https://' . $game . '.games.trovster.com"', $html);
            self::assertSame(9, substr_count($html, 'class="game__thumbnail project__screenshot-trigger"'));
        }
    }

    /** The planes have a section of their own, and addresses of their own. */
    #[Test]
    public function tinyTarmacLandingLinksToTheTinyTurbulenceGames(): void
    {
        self::assertSame(1, preg_match('/<section id="tiny-turbulence".*?<\/section>/s', self::page('/tiny-tarmac'), $section));
        self::assertStringNotContainsString('Coming soon', self::page('/tiny-tarmac'));

        foreach (['tiny-turbulence', 'tiny-turbulence-2'] as $game) {
            self::assertStringContainsString('<a href="https://games.trovster.com/' . $game . '" class="game-card"', $section[0]);
            self::assertStringContainsString("/img/games/{$game}/icon.webp", $section[0]);
            self::assertFileExists(self::buildPath("img/games/{$game}/icon.webp"));
            self::assertStringNotContainsString('href="https://games.trovster.com/' . $game . '"', self::page('/'));
            $html = self::page('/' . $game);
            self::assertStringContainsString('href="https://games.trovster.com/tiny-tarmac#tiny-turbulence" class="game__back"', $html);
            self::assertStringContainsString('href="https://' . $game . '.games.trovster.com"', $html);
            self::assertSame(9, substr_count($html, 'class="game__thumbnail project__screenshot-trigger"'));
        }

        $html = self::page('/tiny-turbulence');
        self::assertStringContainsString('<h2 id="game-world" class="section-title">The World</h2>', $html);
        self::assertSame(2, substr_count($html, 'srcset="https://games.trovster.com/img/games/tiny-turbulence/world-800.webp 800w, https://games.trovster.com/img/games/tiny-turbulence/world-1200.webp 1200w, https://games.trovster.com/img/games/tiny-turbulence/world.webp 2400w"'));
    }

    /** Every vehicle there is to choose from, on the game's own stand, before the places to drive them. */
    #[Test]
    public function gamesWithAChoiceOfVehiclesShowThem(): void
    {
        $games = [
            'tiny-tarmac/kerb-appeal' => ['Cars', 4], 'tiny-tarmac/open-wheels' => ['Cars', 4], 'tiny-tarmac/silent-running' => ['Cars', 4], 'tiny-tarmac/mud-scramble' => ['Cars', 4], 'tiny-tarmac/loose-ends' => ['Cars', 4], 'tiny-tarmac/quick-off-the-mark' => ['Cars', 4],
            'tiny-tarmac/heavy-traffic' => ['Trucks', 4], 'tiny-tarmac/crush-hour' => ['Trucks', 4], 'tiny-tarmac/beyond-the-map' => ['Vehicles', 4],
            'tiny-tarmac/knee-down' => ['Bikes', 4], 'tiny-tarmac/big-air' => ['Bikes', 4], 'tiny-tarmac/full-lock' => ['Bikes', 4],
            'tiny-tide-2' => ['Boats', 4, 'pool', 'in a round pool'], 'tiny-turbulence-2' => ['Planes', 4, 'runway', 'on a grass landing strip'], 'tailhook' => ['Jets', 3, 'deck', 'on the deck of an aircraft carrier'],
            'rough-draft' => ['Cars', 6, 'road', 'on a straight road'], 'hairpin-heroes' => ['Cars', 3, 'podium'], 'turbo-poly-rally' => ['Vehicles', 4, 'disc'],
        ];
        foreach ($games as $path => $expected) {
            [$title, $count, $stand, $on] = $expected + [2 => 'turntable', 3 => 'on a turntable'];
            $html = self::page('/' . $path);
            $game = str_replace('/', '-', $path);
            $source = dirname(__DIR__, 2) . '/source';
            preg_match_all('/data-character="([a-z0-9-]+)" data-name="[^"]+" data-front="0\.7"(?: data-colour="#[0-9a-f]{6}")?>\s+<img src="https:\/\/games\.trovster\.com(\/img\/games\/' . $game . '\/vehicle-\1\.webp)" alt="[^"]+, ' . $on . '\."[^>]*>\s+<\/div>\s+<h3>[^<]+<\/h3>\s+(?:<p>[^<]+\.<\/p>\s+)?<\/li>/', $html, $matches);

            self::assertCount($count, array_unique($matches[1]), $path);
            self::assertStringContainsString('<h2 id="game-vehicles" class="section-title">' . $title . '</h2>', $html);
            self::assertStringContainsString('data-models="https://games.trovster.com/models/vehicles/' . $game . '" data-stand="' . $stand . '"', $html);
            self::assertSame(in_array($path, ['rough-draft', 'hairpin-heroes'], true) ? 0 : $count, substr_count(explode('</section>', explode('class="game__vehicles"', $html)[1])[0], '<p>'), $path);
            self::assertStringContainsString('/characters-', $html);
            foreach ($matches[1] as $i => $vehicle) {
                self::assertFileExists($source . '/models/vehicles/' . $game . '/' . $vehicle . '.glb');
                self::assertFileExists($source . $matches[2][$i]);
            }
        }

        self::assertFileExists(dirname(__DIR__, 2) . '/source/models/vehicles/hairpin-heroes/podium.glb');
        foreach (['/tiny-tarmac/1', '/shoebox-skatepark'] as $without) {
            self::assertStringNotContainsString('game__vehicles', self::page($without));
        }
    }

    /** A picture of every track, before the screenshots. */
    #[Test]
    public function flatOutGamesShowTheirTracks(): void
    {
        foreach (['kerb-appeal' => 'track', 'heavy-traffic' => 'track', 'mud-scramble' => 'track', 'open-wheels' => 'track', 'silent-running' => 'track', 'loose-ends' => 'track', 'beyond-the-map' => 'stage', 'quick-off-the-mark' => 'strip', 'crush-hour' => 'arena', 'knee-down' => 'track', 'big-air' => 'track', 'full-lock' => 'track'] as $game => $name) {
            $html = self::page('/tiny-tarmac/' . $game);
            preg_match_all('/<img src="https:\/\/games\.trovster\.com(\/img\/games\/tiny-tarmac-' . $game . '\/track-[a-z-]+\.webp)"\s+srcset="[^"]+" sizes="[^"]+"\s+alt="[^"]+, seen from above"/', $html, $matches);

            self::assertCount(6, array_unique($matches[1]));
            self::assertSame(6, substr_count($html, 'class="game__track project__screenshot-trigger"'));
            self::assertSame(6, substr_count($html, 'aria-label="Next ' . $name . '"'));
            foreach ($matches[1] as $image) {
                self::assertFileExists(dirname(__DIR__, 2) . '/source' . $image);
            }
            self::assertLessThan(strpos($html, 'id="game-tracks"'), strpos($html, 'id="game-screenshots"'));
        }

        self::assertStringNotContainsString('game__tracks', self::page('/tiny-tarmac/1'));
    }

    /** One picture of the whole world, before the screenshots, with nothing written under it. */
    #[Test]
    public function originalsAndOddJobsShowTheirWorld(): void
    {
        foreach (['1', '2', '3', 'airport', 'circus', 'construction', 'dinosaur-park', 'farm', 'fire', 'garbage', 'harbour', 'ice-cream', 'moon', 'movie', 'moving-house', 'pizza', 'snow', 'wedding'] as $game) {
            $html = self::page('/tiny-tarmac/' . $game);
            $image = '/img/games/tiny-tarmac' . ($game === '1' ? '' : '-' . $game) . '/world.webp';

            self::assertSame(1, substr_count($html, '<h2 id="game-world" class="section-title">The World</h2>'));
            self::assertSame(1, substr_count($html, 'popovertarget="game-world-1"'));
            self::assertSame(2, substr_count($html, '<img src="https://games.trovster.com' . $image . '"'));
            self::assertStringContainsString('--track-outline: polygon(', $html);
            self::assertStringNotContainsString('game__lightbox-title', $html);
            self::assertFileExists(dirname(__DIR__, 2) . '/source' . $image);
            self::assertLessThan(strpos($html, 'id="game-world"'), strpos($html, 'id="game-screenshots"'));
        }

        self::assertStringNotContainsString('game__world', self::page('/tiny-tarmac/kerb-appeal'));
    }

    /** The city, desert and forest, each with its name under it. */
    #[Test]
    public function escapeShowsItsThreeWorlds(): void
    {
        $html = self::page('/tiny-tarmac/escape');

        self::assertStringContainsString('<h2 id="game-tracks" class="section-title">Worlds</h2>', $html);
        self::assertStringNotContainsString('id="game-world"', $html);
        self::assertStringContainsString('aria-label="Next world"', $html);

        foreach (['City', 'Desert', 'Forest'] as $index => $world) {
            $image = '/img/games/tiny-tarmac-escape/world-' . strtolower($world);

            self::assertStringContainsString('<span class="game__track-name">' . $world . '</span>', $html);
            self::assertStringContainsString('popovertarget="game-track-' . ($index + 1) . '"', $html);
            self::assertFileExists(dirname(__DIR__, 2) . '/source' . $image . '.webp');
        }
    }

    /** The islands, the harbour, and each course of the one that's a race. */
    #[Test]
    public function tinyTidesShowTheirMaps(): void
    {
        foreach (['tiny-tide', 'tiny-tide-3'] as $game) {
            $html = self::page('/' . $game);

            self::assertStringContainsString('<h2 id="game-world" class="section-title">The World</h2>', $html);
            self::assertSame(2, substr_count($html, '<img src="https://games.trovster.com/img/games/' . $game . '/world.webp"'));
        }

        $html = self::page('/tiny-tide-2');

        self::assertStringContainsString('<h2 id="game-tracks" class="section-title">Courses</h2>', $html);
        self::assertSame(6, substr_count($html, 'aria-label="Next course"'));

        foreach (['Regatta Bay', 'Pot Luck', 'Skerry Go Round', 'Choppy Channel', 'Night Boat', 'Ice Breaker'] as $course) {
            self::assertStringContainsString('<span class="game__track-name">' . $course . '</span>', $html);
        }
    }

    /** A map of each course of the one that's a race. */
    #[Test]
    public function tinyTurbulence2ShowsItsCourses(): void
    {
        $html = self::page('/tiny-turbulence-2');

        self::assertStringContainsString('<h2 id="game-tracks" class="section-title">Courses</h2>', $html);

        foreach (['Hedge End', 'Much Flapping', 'Little Drifting', 'Windy Bottom', 'Great Stalling', 'Nether Climbing'] as $course) {
            self::assertStringContainsString('<span class="game__track-name">' . $course . '</span>', $html);
        }
    }

    /** Phones and thumbnails get smaller files: only a full-screen map, or a world as wide as the page, is ever the full size. */
    #[Test]
    public function mapsComeInEachWidthOfTheirSrcset(): void
    {
        $maps = 0;

        foreach ([...glob(self::buildPath('*/index.html')) ?: [], ...glob(self::buildPath('*/*/index.html')) ?: []] as $page) {
            $html = (string) file_get_contents($page);
            preg_match_all('/<(span class="game__track-picture"|dialog[^>]+game__lightbox--track[^>]+)>\s*<img ([^>]+)>/', $html, $matches, PREG_SET_ORDER);
            self::assertCount(2 * substr_count($html, 'class="game__track project__screenshot-trigger"'), $matches, $page);
            $maps += count($matches);

            foreach ($matches as [, $around, $attributes]) {
                self::assertSame(1, preg_match('/srcset="([^"]+)" sizes="[^"]+"/', $attributes, $srcset), $page);
                self::assertSrcsetIsBuilt($srcset[1]);

                $widths = match (true) {
                    str_contains($attributes, '/world.webp') => '800w, 1200w, 2400w',
                    str_starts_with($around, 'span') => '400w, 800w',
                    default => '800w, 1200w, 1600w',
                };
                self::assertSame($widths, preg_replace('/https:\S+ /', '', $srcset[1]), $page);
            }
        }

        self::assertGreaterThan(0, $maps);
    }

    /** Decodes the code on every game's page, so one that opens the wrong address fails here. */
    #[Test]
    public function qrCodeOpensTheGame(): void
    {
        $pages = array_filter([...glob(self::buildPath('*/index.html')) ?: [], ...glob(self::buildPath('*/*/index.html')) ?: []], static fn (string $page): bool => str_contains((string) file_get_contents($page), 'class="game__button"'));

        self::assertNotEmpty($pages);

        foreach ($pages as $page) {
            $html = (string) file_get_contents($page);

            self::assertMatchesRegularExpression('/<h2 class="title">[^<]+<\/h2>/', $html, $page);
            self::assertMatchesRegularExpression('/<p class="tagline">[^<]+<\/p>/', $html, $page);
            self::assertSame(1, preg_match('/<a href="([^"]+)" rel="external" class="game__button">/', $html, $button), $page);
            self::assertSame(1, preg_match('/<img src="data:image\/png;base64,([^"]+)" alt="QR code for /', $html, $code), $page);
            self::assertSame($button[1], (string) new QRCode()->readFromBlob((string) base64_decode($code[1], true)), $page);
        }
    }

    #[Test]
    public function screenshotsOpenInPopoversThatLoopRound(): void
    {
        $html = self::page('/turbo-poly-rally');

        self::assertStringContainsString('popovertarget="game-screenshot-1"', $html);
        self::assertStringContainsString('id="game-screenshot-6"', $html);
        self::assertStringContainsString('popovertarget="game-screenshot-6"', $html);
        self::assertStringContainsString('data-project-screenshot="previous"', $html);
        self::assertStringContainsString('data-project-screenshot="next"', $html);
        self::assertStringContainsString('<svg width="26" height="26" class="icon hugeicon"', $html);
        self::assertSame(6, substr_count($html, 'class="game__lightbox project__screenshot-popover"'));
        self::assertMatchesRegularExpression('/<script type="module" src="https:\/\/games\.trovster\.com\/assets\/build\/assets\/screenshots-[^"]+\.js"><\/script>/', $html);
    }

    #[Test]
    public function screenshotsSwipeAndTapsOutsideThemDoNotReachThePageUnderneath(): void
    {
        $js = (string) file_get_contents(dirname(__DIR__, 2) . '/resources/js/screenshots.js');

        self::assertStringContainsString("x < 0 ? 'next' : 'previous'", $js);
        self::assertStringContainsString('!pressedWithPopover.contains(event.target)', $js);
    }

    #[Test]
    public function screenshotPopoverLeavesRoomForItsArrowsAndDarkensTheIosToolbars(): void
    {
        $css = (string) file_get_contents(dirname(__DIR__, 2) . '/resources/css/games.css');

        // 100vw includes the scrollbar, so the arrows never fitted with a mouse plugged in.
        self::assertStringNotContainsString('100vw - ', $css);
        self::assertMatchesRegularExpression('/body:has\(\.game__lightbox:popover-open\) \{\s+background-color: #000;/', $css);
    }

    /** Every width in a card's srcset is a built file of that width, so a game missing its smaller artwork fails here. */
    #[Test]
    public function cardArtworkComesInEachWidthOfItsSrcset(): void
    {
        $matches = [[], []];
        foreach (['/', '/paper-craft', '/tiny-tarmac', '/dog-and-duffer', '/sewniverse'] as $path) {
            preg_match_all('/<span class="game-card__artwork">\s*<img [^>]*srcset="([^"]+)"/', self::page($path), $pageMatches);
            $matches[1] = [...$matches[1], ...$pageMatches[1]];
        }

        self::assertCount(92, $matches[1]);

        foreach ($matches[1] as $srcset) {
            self::assertSrcsetIsBuilt($srcset);
        }
    }

    /**
     * Cut from the games' own 1500 × 810 logos with the same crop, never trimmed to their own edges, or the logo moves when you go
     * from page to page: 1476x793+16+0, which holds the widest (the first) and the tallest (the second and the third). The Arcade games'
     * and the Odd Jobs' are taller, for their taglines and names, and are only the same size as each other: 1476x945+12+4 of 1500 × 960,
     * and 1466x928+12+0 of 1500 × 930.
     */
    #[Test]
    public function theTinyTarmacLogosAreTheSameSizeSoTheyStayPutBetweenPages(): void
    {
        $games = ['tiny-tarmac', 'tiny-tarmac-2', 'tiny-tarmac-3'];
        $sizes = array_map(static fn (string $game): array|false => getimagesize(self::buildPath("img/games/{$game}/logo.webp")), $games);

        self::assertIsArray($sizes[0]);

        foreach ($sizes as $size) {
            self::assertSame($sizes[0], $size);
        }

        foreach (['tiny-tarmac-stack-and-send', 'tiny-tarmac-night-sort', 'tiny-tarmac-weak-bridge', 'tiny-tarmac-return-to-sender'] as $game) {
            self::assertSame([1200, 768], array_slice(getimagesize(self::buildPath("img/games/{$game}/logo.webp")) ?: [], 0, 2), $game);
        }

        foreach (['tiny-tarmac-airport', 'tiny-tarmac-movie', 'tiny-tarmac-escape', 'tiny-tarmac-circus', 'tiny-tarmac-harbour', 'tiny-tarmac-farm', 'tiny-tarmac-snow', 'tiny-tarmac-construction', 'tiny-tarmac-garbage', 'tiny-tarmac-moon', 'tiny-tarmac-dinosaur-park', 'tiny-tarmac-pizza', 'tiny-tarmac-moving-house', 'tiny-tarmac-ice-cream', 'tiny-tarmac-fire', 'tiny-tarmac-wedding'] as $game) {
            self::assertSame([1200, 760], array_slice(getimagesize(self::buildPath("img/games/{$game}/logo.webp")) ?: [], 0, 2), $game);
        }
    }

    #[Test]
    public function onlyTheGamesAreBuiltAsPages(): void
    {
        foreach (['paper-craft/whoosh', 'dog-and-duffer/puck-around', 'sewniverse/rocket-hop', 'tiny-tarmac/1', 'tiny-tarmac/2', 'tiny-tarmac/3', 'tiny-tarmac/airport', 'tiny-tarmac/movie', 'tiny-tarmac/weak-bridge', 'tiny-tarmac/kerb-appeal', 'tiny-tarmac/heavy-traffic', 'tiny-tarmac/mud-scramble', 'tiny-tarmac/quick-off-the-mark', 'tiny-tarmac/open-wheels', 'tiny-tarmac/loose-ends', 'tiny-tarmac/beyond-the-map', 'tiny-tarmac/silent-running', 'tiny-tarmac/crush-hour', 'tiny-tarmac/knee-down', 'tiny-tarmac/big-air', 'tiny-tarmac/full-lock', 'tiny-tarmac/dinosaur-park', 'tiny-tarmac/pizza', 'tiny-tarmac/moving-house', 'tiny-tarmac/ice-cream', 'tiny-tarmac/fire', 'tiny-tarmac/wedding', 'tiny-tide', 'tiny-tide-2', 'tiny-tide-3', 'tiny-turbulence', 'tiny-turbulence-2'] as $path) {
            $html = self::page($path);
            self::assertStringContainsString('<link rel="canonical" href="https://games.trovster.com/' . $path . '" />', $html);
            self::assertStringContainsString('class="game__button"', $html);
        }
        foreach (['paper-craft', 'dog-and-duffer', 'sewniverse', 'tiny-tarmac'] as $path) {
            self::assertStringContainsString('<link rel="canonical" href="https://games.trovster.com/' . $path . '" />', self::page($path));
        }
        foreach (['whoosh' => 'paper-craft/whoosh', 'tiny-tarmac-2' => 'tiny-tarmac/2', 'rocket-hop' => 'sewniverse/rocket-hop', 'puck-around' => 'dog-and-duffer/puck-around'] as $old => $new) {
            self::assertStringContainsString('http-equiv="refresh" content="0; url=https://games.trovster.com/' . $new . '"', self::page($old));
        }
    }

    /** GitHub Pages serves the site from a sub-folder until the custom domain is set, so nothing may point at the root. */
    #[Test]
    public function nothingLinksToTheRootSoTheSiteWorksInASubFolder(): void
    {
        $files = [
            ...glob(self::buildPath('{,*/,*/*/}index.html'), GLOB_BRACE) ?: [],
            ...glob(self::buildPath('assets/build/assets/*.css')) ?: [],
        ];

        self::assertNotEmpty($files);

        foreach ($files as $file) {
            self::assertDoesNotMatchRegularExpression('#(?:href|src|content)="/(?!/)|url\\(["\']?/(?!/)#', (string) file_get_contents($file), $file);
        }

        self::assertStringNotContainsString('": "/', (string) file_get_contents(self::buildPath('site.webmanifest')));
    }

    /** The head describes this site alone: full share URLs, and nothing pointing back to trovster.com. */
    #[Test]
    public function headLinksOnlyToThisSiteWithFullShareUrls(): void
    {
        foreach (['/', '/backcountry-run'] as $path) {
            $head = (string) strstr(self::page($path), '</head>', true);

            self::assertStringNotContainsString('www.trovster.com', $head, $path);
            self::assertStringNotContainsString('webmention', $head, $path);
            self::assertMatchesRegularExpression('/<meta property="og:url" content="https:\\/\\/games\\.trovster\\.com[^"]*" \\/>/', $head, $path);
            self::assertMatchesRegularExpression('/<meta property="og:image" content="https:\\/\\/games\\.trovster\\.com\\/[^"]+" \\/>/', $head, $path);
            self::assertMatchesRegularExpression('/<meta name="twitter:image" content="https:\\/\\/games\\.trovster\\.com\\/[^"]+" \\/>/', $head, $path);
        }
    }
}
