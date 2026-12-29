<?php

declare(strict_types=1);

namespace Tests\Feature;

use chillerlan\QRCode\QRCode;
use PHPUnit\Framework\Attributes\Test;

final class GamesTest extends TestCase
{
    #[Test]
    public function indexShowsTheGamesAsCardsInOrder(): void
    {
        $html = self::page('/');

        preg_match_all('/<a href="https:\/\/games\.trovster\.com\/([a-z0-9-]+)" class="game-card"/', $html, $matches);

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
            // Paper Craft, below the rest.
            'whoosh',
            'crumple-zone',
            'flick',
            'drift',
            'lantern',
            'paper-zoo',
            // Tiny Tarmac, below that.
            'tiny-tarmac',
            'tiny-tarmac-2',
            'tiny-tarmac-3',
            'tiny-tarmac-airport',
            'tiny-tarmac-movie',
            'tiny-tarmac-escape',
            'tiny-tarmac-circus',
            'tiny-tarmac-harbour',
            'tiny-tarmac-farm',
            'tiny-tarmac-snow',
            'tiny-tarmac-construction',
            'tiny-tarmac-garbage',
            'tiny-tarmac-moon',
            // Tiny Tarmac: Arcade, below that.
            'tiny-tarmac-stack-and-send',
            'tiny-tarmac-night-sort',
            'tiny-tarmac-weak-bridge',
            'tiny-tarmac-return-to-sender',
            // The Dog & Duffer, below that.
            'puck-around',
            'pot-luck',
            'shove-it',
            'table-manners',
            'nine-lives',
            'board-stupid',
            // The Sewniverse, below that.
            'rocket-hop',
            'bobble-up',
            'cosmic-stitch',
            'patch-dash',
            'button-fling',
        ], $matches[1]);
        self::assertStringContainsString('<strong>Small games.</strong> Playable in the browser.', $html);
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
        $html = (string) strstr(self::page('/'), '<section id="paper-craft"', true);

        preg_match_all('/class="game-card" [^>]*data-categories="([^"]+)"/', $html, $games);
        preg_match_all('/<input type="radio" name="category" value="([^"]*)"/', $html, $filters);

        self::assertCount(substr_count($html, 'class="game-card"'), $games[1]);
        self::assertSame(['', 'Driving', 'Racing', 'Arcade', 'Relaxing', 'Sports', 'Puzzle'], $filters[1]);
        self::assertSame(array_values(array_unique(explode(',', implode(',', $games[1])))), array_slice($filters[1], 1));
    }

    /** Its games are only in its own section, which the first button above the filters scrolls to, with the paper toys before them. */
    #[Test]
    public function indexKeepsThePaperCraftGamesInTheirOwnSection(): void
    {
        [$others, $rest] = explode('<section id="paper-craft"', self::page('/'));
        [$paperCraft, $rest] = explode('<section id="tiny-tarmac"', $rest);
        $sewniverse = explode('<section id="sewniverse"', $rest)[1];

        self::assertMatchesRegularExpression('/<a href="#paper-craft" class="mat-button">\s*<img src="[^"]+" alt="Paper Craft" [^>]+>\s*<\/a>\s*<a href="#tiny-tarmac"/', $others);
        self::assertStringContainsString('Paper Craft: <em>Make sure you don’t get detention.</em></h2>', $paperCraft);
        self::assertStringContainsString('<strong>What will you do in your free period?</strong>', $paperCraft);
        self::assertStringContainsString('Maybe <a href="#paper-craft-newspapers">read the newspapers</a>.', $paperCraft);
        self::assertMatchesRegularExpression('/<summary>\s*<h3 id="paper-craft-newspapers">Read the newspapers<\/h3>/', $paperCraft);

        foreach (['ball', 'plane', 'lantern', 'boat'] as $toy) {
            self::assertStringContainsString("class=\"paper-toys__{$toy}\"", $paperCraft);
            self::assertLessThan(strpos($paperCraft, 'class="game-card"'), strpos($paperCraft, "paper-toys__{$toy}"));
        }

        $games = ['whoosh', 'crumple-zone', 'flick', 'drift', 'lantern', 'paper-zoo'];

        foreach ($games as $game) {
            $card = "<a href=\"https://games.trovster.com/{$game}\" class=\"game-card\"";

            self::assertStringNotContainsString($card, $others);
            self::assertStringContainsString($card, $paperCraft);
            self::assertStringNotContainsString($card, $sewniverse);
        }

        self::assertLessThan(strpos($paperCraft, 'paper-toys__boat'), strpos($paperCraft, 'paper-toys__plane'));
        self::assertMatchesRegularExpression('/<\/div>\s*<details class="newspapers">/', $paperCraft);
        self::assertGreaterThan(strrpos($paperCraft, 'class="game-card"'), strpos($paperCraft, '<details class="newspapers">'));
        [$newspaperHtml] = explode('</details>', explode('<details class="newspapers">', $paperCraft)[1]);
        self::assertStringNotContainsString('<a ', $newspaperHtml);
        preg_match_all('/alt="([^"]+) newspaper front page"/', $newspaperHtml, $newspapers);
        self::assertSame(['Whoosh', 'Crumple Zone', 'Flick', 'Drift', 'Lantern', 'Paper Zoo'], $newspapers[1]);

        foreach ($games as $game) {
            self::assertStringContainsString("popovertarget=\"newspaper-{$game}\"", $newspaperHtml);
            self::assertStringContainsString("<dialog popover=\"auto\" id=\"newspaper-{$game}\"", $newspaperHtml);
            self::assertStringContainsString("srcset=\"https://games.trovster.com/img/games/{$game}/newspaper-600.webp 600w, https://games.trovster.com/img/games/{$game}/newspaper.webp 1050w\"", $newspaperHtml);
            $thumbnailSize = getimagesize(self::buildPath("img/games/{$game}/newspaper-600.webp"));
            self::assertIsArray($thumbnailSize);
            self::assertSame([600, 849], array_slice($thumbnailSize, 0, 2));
            $size = getimagesize(self::buildPath("img/games/{$game}/newspaper.webp"));
            self::assertIsArray($size);
            self::assertSame([1050, 1485], array_slice($size, 0, 2));
        }
    }

    /** Its games are only in its own section, between Paper Craft's and the Arcade games', with the truck on its road after them. */
    #[Test]
    public function indexKeepsTheTinyTarmacGamesInTheirOwnSectionWithATruckOnTheRoad(): void
    {
        [$others, $rest] = explode('<section id="tiny-tarmac"', self::page('/'));
        [$tinyTarmac, $rest] = explode('<section id="tiny-tarmac-arcade"', $rest);

        self::assertMatchesRegularExpression('/<a href="#tiny-tarmac" class="tarmac-button">\s*<img src="[^"]+" alt="Tiny Tarmac" [^>]+>\s*<\/a>\s*<a href="#dog-and-duffer"/', $others);
        self::assertStringContainsString('Tiny Tarmac: <em>Mind the lamppost.</em></h2>', $tinyTarmac);
        self::assertStringContainsString('or <a href="#tiny-tarmac-arcade">check out the arcade</a>.', $tinyTarmac);
        self::assertMatchesRegularExpression('/<button type="button" class="tarmac-truck" data-model="[^"]+\/models\/truck\.glb"/', $tinyTarmac);
        self::assertGreaterThan(strrpos($tinyTarmac, 'class="game-card"'), strpos($tinyTarmac, 'class="tarmac-truck"'));
        self::assertFileExists(self::buildPath('models/truck.glb'));
        self::assertFileExists(self::buildPath('img/tiny-tarmac/lettering.webp'));

        preg_match_all('/<a href="https:\/\/games\.trovster\.com\/([a-z0-9-]+)" class="game-card"/', $tinyTarmac, $cards);
        self::assertSame(['tiny-tarmac', 'tiny-tarmac-2', 'tiny-tarmac-3', 'tiny-tarmac-airport', 'tiny-tarmac-movie', 'tiny-tarmac-escape', 'tiny-tarmac-circus', 'tiny-tarmac-harbour', 'tiny-tarmac-farm', 'tiny-tarmac-snow', 'tiny-tarmac-construction', 'tiny-tarmac-garbage', 'tiny-tarmac-moon'], $cards[1]);
        self::assertStringNotContainsString('<a href="https://games.trovster.com/tiny-tarmac" class="game-card"', $others . $rest);
    }

    /** Its games, and their icons, are only in its own section, between Tiny Tarmac's and the Dog & Duffer's. */
    #[Test]
    public function indexKeepsTheTinyTarmacArcadeGamesInTheirOwnSection(): void
    {
        [$others, $rest] = explode('<section id="tiny-tarmac-arcade"', self::page('/'));
        [$arcade, $below] = explode('<section id="dog-and-duffer"', $rest);

        self::assertStringContainsString('Tiny Tarmac: <em>Arcade</em></h2>', $arcade);

        foreach (['tiny-tarmac-stack-and-send', 'tiny-tarmac-night-sort', 'tiny-tarmac-weak-bridge', 'tiny-tarmac-return-to-sender'] as $game) {
            self::assertSame(2, substr_count($arcade, "<a href=\"https://games.trovster.com/{$game}\""), $game); // its icon and its card
            self::assertStringNotContainsString("<a href=\"https://games.trovster.com/{$game}\"", $others . $below);
        }
    }

    /** Its games, and their icons, are only in its own section, between the Arcade games' and the Sewniverse's, with the pub's sign before them. */
    #[Test]
    public function indexKeepsTheDogAndDufferGamesInTheirOwnSectionUnderItsSign(): void
    {
        [$others, $rest] = explode('<section id="dog-and-duffer"', self::page('/'));
        [$pub, $sewniverse] = explode('<section id="sewniverse"', $rest);

        self::assertMatchesRegularExpression('/<a href="#dog-and-duffer" class="pub-button">\s*<img src="[^"]+" alt="Dog &amp; Duffer" [^>]+>\s*<\/a>\s*<a href="#sewniverse"/', $others);
        self::assertStringContainsString('The Dog &amp; Duffer: <em>Nobody’s any good.</em></h2>', $pub);
        self::assertLessThan(strpos($pub, 'class="game-card"'), strpos($pub, '<button type="button" class="pub-sign"'));

        // The board only hangs from the bracket if both are the same size.
        self::assertSame([1000, 1290], array_slice(getimagesize(self::buildPath('img/dog-and-duffer/bracket.webp')) ?: [], 0, 2));
        self::assertSame([1000, 1290], array_slice(getimagesize(self::buildPath('img/dog-and-duffer/board.webp')) ?: [], 0, 2));

        foreach (['puck-around', 'pot-luck', 'shove-it', 'table-manners', 'nine-lives', 'board-stupid'] as $game) {
            self::assertSame(2, substr_count($pub, "<a href=\"https://games.trovster.com/{$game}\""), $game); // its icon and its card
            self::assertStringNotContainsString("<a href=\"https://games.trovster.com/{$game}\"", $others . $sewniverse);
        }
    }

    #[Test]
    public function indexHasAButtonBackToTheTopAfterEachListOfGames(): void
    {
        foreach (preg_split('/<section id="(?:paper-craft|tiny-tarmac|tiny-tarmac-arcade|dog-and-duffer|sewniverse)"/', self::page('/')) ?: [] as $list) {
            self::assertSame(1, substr_count($list, '<a href="#" class="games__top" aria-label="Back to top">'));
            self::assertGreaterThan(strrpos($list, 'class="game-card"'), strpos($list, 'class="games__top"'));
        }
    }

    /** Its games are only in its own section, which the button above the filters scrolls to. */
    #[Test]
    public function indexKeepsTheSewniverseGamesInTheirOwnSection(): void
    {
        [$others, $sewniverse] = explode('<section id="sewniverse"', self::page('/'));

        self::assertMatchesRegularExpression('/<a href="#sewniverse" class="felt-button">Sewniverse<\/a>\s*<\/nav>\s*<fieldset class="games__filter"/', $others);
        self::assertStringContainsString('The Sewniverse: <em>Where Every Thread Leads Somewhere</em></h2>', $sewniverse);

        foreach (['rocket-hop', 'bobble-up', 'cosmic-stitch', 'patch-dash', 'button-fling'] as $game) {
            $card = "<a href=\"https://games.trovster.com/{$game}\" class=\"game-card\"";

            self::assertStringNotContainsString($card, $others);
            self::assertStringContainsString($card, $sewniverse);
        }
    }

    /** Each has a picture, which is all there is without WebGL, and either a model or a planet's fabrics. */
    #[Test]
    public function indexHidesTheSewniversesCharactersInADropdownBelowItsGames(): void
    {
        $html = (string) strstr(self::page('/'), '<section id="sewniverse"');
        $source = dirname(__DIR__, 2) . '/source';

        preg_match_all('/data-character="([a-z]+)"/', $html, $characters);

        self::assertSame(['thimble', 'bob', 'denim', 'patch', 'scraps', 'needle', 'pom', 'tuft', 'mitten', 'cross', 'earth', 'mars', 'jupiter', 'venus'], $characters[1]);
        self::assertGreaterThan(strrpos($html, 'class="game-card"'), strpos($html, '<details class="characters">'));
        self::assertStringContainsString('or <a href="#sewniverse-characters">meet the characters</a>.', $html);
        self::assertMatchesRegularExpression('/<summary>\s*<h3 id="sewniverse-characters">Meet the characters<\/h3>/', $html);

        foreach ($characters[1] as $character) {
            self::assertStringContainsString("<img src=\"https://games.trovster.com/img/characters/{$character}.webp\" alt=\"", $html);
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
        self::assertStringContainsString('<p class="game__summary">An Open-World Driving Experience.</p>', $html);
        self::assertStringContainsString('<meta name="description" content="An open-world buggy game:', $html);
        self::assertStringContainsString('<a href="https://backcountry-run.games.trovster.com" rel="external" class="game__button">', $html);
        self::assertStringContainsString('Play the Game', $html);
        self::assertStringContainsString('<a href="https://github.com/trovster/backcountry-run" rel="external" class="game__code">', $html);
        self::assertStringContainsString('View the code', $html);
        self::assertStringContainsString('aria-label="Screenshot 1 of 6"', $html);
        self::assertStringContainsString('<img src="https://games.trovster.com/img/games/backcountry-run/screenshot-1.webp" alt="The Backcountry Run opening screen', $html);
    }

    /** Decodes the code on every game's page, so one that opens the wrong address fails here. */
    #[Test]
    public function qrCodeOpensTheGame(): void
    {
        $pages = glob(self::buildPath('*/index.html')) ?: [];

        self::assertNotEmpty($pages);

        foreach ($pages as $page) {
            $html = (string) file_get_contents($page);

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
        preg_match_all('/<span class="game-card__artwork">\s*<img [^>]*srcset="([^"]+)"/', self::page('/'), $matches);

        self::assertCount(58, $matches[1]);

        foreach ($matches[1] as $srcset) {
            foreach (explode(', ', $srcset) as $candidate) {
                [$url, $width] = explode(' ', $candidate);
                $size = getimagesize(self::buildPath((string) parse_url($url, PHP_URL_PATH)));

                self::assertIsArray($size, $url);
                self::assertSame((int) $width, $size[0], $url);
            }
        }
    }

    /**
     * Cut from the games' own 1500 × 810 logos with the same crop, never trimmed to their own edges, or the logo moves when you go
     * from page to page: 1476x793+16+0, which holds the widest (the first) and the tallest (the second and the third). The Arcade games'
     * are taller, for their taglines, and are only the same size as each other: 1476x945+12+4 of 1500 × 960.
     */
    #[Test]
    public function theTinyTarmacLogosAreTheSameSizeSoTheyStayPutBetweenPages(): void
    {
        $games = ['tiny-tarmac', 'tiny-tarmac-2', 'tiny-tarmac-3', 'tiny-tarmac-airport', 'tiny-tarmac-movie', 'tiny-tarmac-escape', 'tiny-tarmac-circus', 'tiny-tarmac-harbour', 'tiny-tarmac-farm', 'tiny-tarmac-snow', 'tiny-tarmac-construction', 'tiny-tarmac-garbage', 'tiny-tarmac-moon'];
        $sizes = array_map(static fn (string $game): array|false => getimagesize(self::buildPath("img/games/{$game}/logo.webp")), $games);

        self::assertIsArray($sizes[0]);

        foreach ($sizes as $size) {
            self::assertSame($sizes[0], $size);
        }

        foreach (['tiny-tarmac-stack-and-send', 'tiny-tarmac-night-sort', 'tiny-tarmac-weak-bridge', 'tiny-tarmac-return-to-sender'] as $game) {
            self::assertSame([1200, 768], array_slice(getimagesize(self::buildPath("img/games/{$game}/logo.webp")) ?: [], 0, 2), $game);
        }
    }

    #[Test]
    public function onlyTheGamesAreBuiltAsPages(): void
    {
        $directories = array_map(static fn (string $page): string => basename(dirname($page)), glob(self::buildPath('*/index.html')) ?: []);

        self::assertSame([
            'backcountry-run',
            'balloon-bonk',
            'board-stupid',
            'bobble-up',
            'button-fling',
            'cosmic-stitch',
            'crazy-cube-golf',
            'crumple-zone',
            'drift',
            'embers',
            'flick',
            'flicker',
            'foxtrot',
            'hairpin-heroes',
            'lantern',
            'lofty',
            'marble-arch-rivals',
            'neon-thread',
            'nine-lives',
            'nudge',
            'one-step-beyond',
            'paper-round',
            'paper-zoo',
            'patch-dash',
            'peak-alpine-rush',
            'piece-of-me',
            'pot-luck',
            'puck-around',
            'rocket-hop',
            'roll',
            'rough-draft',
            'shoebox-skatepark',
            'shove-it',
            'soar',
            'table-manners',
            'tailhook',
            'the-last-pickaxe',
            'tiny-tarmac-2',
            'tiny-tarmac-3',
            'tiny-tarmac-airport',
            'tiny-tarmac-circus',
            'tiny-tarmac-construction',
            'tiny-tarmac-escape',
            'tiny-tarmac-farm',
            'tiny-tarmac-garbage',
            'tiny-tarmac-harbour',
            'tiny-tarmac-moon',
            'tiny-tarmac-movie',
            'tiny-tarmac-night-sort',
            'tiny-tarmac-return-to-sender',
            'tiny-tarmac-snow',
            'tiny-tarmac-stack-and-send',
            'tiny-tarmac-weak-bridge',
            'tiny-tarmac',
            'transporter',
            'turbo-poly-rally',
            'wet-paint-racing',
            'whoosh',
        ], $directories);
    }

    /** GitHub Pages serves the site from a sub-folder until the custom domain is set, so nothing may point at the root. */
    #[Test]
    public function nothingLinksToTheRootSoTheSiteWorksInASubFolder(): void
    {
        $files = [
            ...glob(self::buildPath('{,*/}index.html'), GLOB_BRACE) ?: [],
            ...glob(self::buildPath('assets/build/assets/*.css')) ?: [],
        ];

        self::assertCount(60, $files);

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
