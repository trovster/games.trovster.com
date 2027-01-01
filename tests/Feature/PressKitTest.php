<?php

declare(strict_types=1);

namespace Tests\Feature;

use PharData;
use PHPUnit\Framework\Attributes\Test;
use RecursiveIteratorIterator;

final class PressKitTest extends TestCase
{
    /** Nothing on the page is missing, and nothing in the kit is missing from the page. */
    #[Test]
    public function everythingInTheKitIsOnThePage(): void
    {
        preg_match_all('#https://games\.trovster\.com/((?:press-kit|img/tiny-tarmac/press-kit)/[^" ]+)#', self::page('/tiny-tarmac/press-kit'), $files);
        foreach ($files[1] as $file) {
            self::assertFileExists(self::buildPath($file));
        }

        $kit = array_map(static fn (string $file): string => substr($file, strlen(self::buildPath())), glob(self::buildPath('press-kit/tiny-tarmac/*/*')) ?: []);
        self::assertCount(6 * 2 + 3 + 4 * 2 + 4 * 2 + 23 * 3, $kit);
        self::assertSame([], array_diff($kit, $files[1]));
    }

    #[Test]
    public function eachFilmPlaysInAPopover(): void
    {
        $html = self::page('/tiny-tarmac/press-kit');

        foreach (['series', '1', '2', '3'] as $film) {
            self::assertStringContainsString("popovertarget=\"film-{$film}\"", $html);
            self::assertMatchesRegularExpression("#<dialog id=\"film-{$film}\" popover=\"auto\" class=\"game__lightbox game__lightbox--film\"[^>]*>\s*<div class=\"film\"[^>]*>\s*<video src=\"https://games\.trovster\.com/press-kit/tiny-tarmac/films/tiny-tarmac-{$film}-long\.mp4\"#", $html);
            self::assertFileExists(self::buildPath("press-kit/tiny-tarmac/films/tiny-tarmac-{$film}-long.mp4"));
        }

        self::assertMatchesRegularExpression('#/assets/build/assets/film-[^"]+\.js"#', $html); // plays them, and stops them
    }

    /** It's 16 MB, so it isn't downloaded until somebody plays it. */
    #[Test]
    public function theTinyTarmacPageHasTheTrailer(): void
    {
        $html = self::page('/tiny-tarmac');

        self::assertSame(1, preg_match('#series-introduction.*?<div id="trailer".*?(<video[^>]*>).*?<ul class="tiny-sections">#s', $html, $trailer));
        self::assertStringContainsString('/tiny-tarmac-series-long.mp4"', $trailer[1]);
        self::assertStringContainsString('preload="none"', $trailer[1]);
        self::assertStringNotContainsString('autoplay', $trailer[1]);
        self::assertSame(2, substr_count($html, 'popovertarget="film-series"') - substr_count($html, 'popovertargetaction="hide"'));
        self::assertMatchesRegularExpression('#/assets/build/assets/film-[^"]+\.js"#', $html);
    }

    #[Test]
    public function theOddJobsAndTheSeaAndTheSkyEachHaveAWallpaper(): void
    {
        preg_match_all('#<p>From <a href="https://games\.trovster\.com/([^"]+)">#', self::page('/tiny-tarmac/press-kit'), $games);

        $jobs = ['airport', 'circus', 'construction', 'dinosaur-park', 'farm', 'fire', 'garbage', 'harbour', 'ice-cream', 'moon', 'movie', 'moving-house', 'pizza', 'snow', 'wedding'];
        self::assertEqualsCanonicalizing([...array_map(static fn (string $job): string => "tiny-tarmac-{$job}", $jobs), 'tiny-tide', 'tiny-turbulence'], $games[1]);
    }

    /** All of it but the films, which have their own links. */
    #[Test]
    public function thePicturesAreInOneFile(): void
    {
        $names = [];
        foreach (new RecursiveIteratorIterator(new PharData(self::buildPath('press-kit/tiny-tarmac-press-kit.zip'))) as $file) {
            $names[] = basename(dirname((string) $file)) . '/' . basename((string) $file);
        }
        $pictures = array_map(static fn (string $file): string => basename(dirname($file)) . '/' . basename($file), glob(self::buildPath('press-kit/tiny-tarmac/{logos,big-red,artwork,wallpapers}/*'), GLOB_BRACE) ?: []);

        self::assertEqualsCanonicalizing($pictures, $names);
    }

    /** For links straight to them. */
    #[Test]
    public function eachSectionHasItsOwnId(): void
    {
        $pages = [
            '/' => ['paper-craft', 'tiny-tarmac', 'dog-and-duffer', 'sewniverse', 'more-games'],
            '/tiny-tarmac' => ['trailer', 'prints', 'originals', 'odd-jobs', 'arcade', 'flat-out', 'off-the-circuit', 'two-wheels', 'tiny-tide', 'tiny-turbulence', 'press-kit'],
            '/tiny-tarmac/press-kit' => ['logos', 'big-red', 'artwork', 'films', 'wallpapers'],
        ];

        foreach ($pages as $page => $sections) {
            preg_match_all('# id="([^"]+)"#', self::page($page), $ids);
            self::assertSame([], array_diff($sections, $ids[1]), $page);
            self::assertSame(array_unique($ids[1]), $ids[1], $page);
        }
    }

    #[Test]
    public function theTinyTarmacPageLinksToIt(): void
    {
        self::assertStringContainsString('<a href="https://games.trovster.com/tiny-tarmac/press-kit" class="print__button game__button">', self::page('/tiny-tarmac'));
        self::assertStringContainsString('<meta property="og:image" content="https://games.trovster.com/img/tiny-tarmac/press-kit/og-image.jpg" />', self::page('/tiny-tarmac/press-kit'));
        self::assertSame([1200, 630], array_slice(getimagesize(self::buildPath('img/tiny-tarmac/press-kit/og-image.jpg')) ?: [], 0, 2));
    }
}
