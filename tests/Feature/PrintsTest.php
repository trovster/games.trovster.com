<?php

declare(strict_types=1);

namespace Tests\Feature;

use PHPUnit\Framework\Attributes\Test;

final class PrintsTest extends TestCase
{
    #[Test]
    public function everyKitHasItsDrawingsAndDownloads(): void
    {
        $html = self::page('/tiny-tarmac/prints');
        $kits = json_decode((string) file_get_contents(self::buildPath('models/prints/kits.json')), true)['kits'];

        // The town is all of them together, and the only one that isn't a kit to print.
        self::assertCount(12, $kits);
        self::assertStringContainsString('data-print="town"', $html);
        unset($kits['town']);

        foreach ($kits as $slug => $kit) {
            self::assertSame(1, preg_match('/<article id="' . $slug . '".*?<\/article>/s', $html, $sheet), $slug);
            self::assertStringContainsString('<a href="#' . $slug . '">', $html);
            self::assertStringContainsString('data-print="' . $slug . '"', $sheet[0]);
            self::assertSame(3, substr_count($sheet[0], '<figcaption>'));

            foreach ($kit['parts'] as $part) {
                self::assertSame($part['count'] > 0 ? 1 : 0, substr_count($sheet[0], "/{$part['name']}.stl\""), "{$slug}: {$part['name']}");
            }
        }

        preg_match_all('#https://games\.trovster\.com/((?:models|img/tiny-tarmac)/prints/[^"]+)"#', $html, $files);
        self::assertGreaterThan(80, count($files[1]));
        foreach (array_unique($files[1]) as $file) {
            self::assertFileExists(self::buildPath($file));
        }
    }

    /** The page colours each part's faces in the order they're in its file. */
    #[Test]
    public function bigRedIsInFourColours(): void
    {
        $kits = json_decode((string) file_get_contents(self::buildPath('models/prints/kits.json')), true)['kits'];

        foreach ($kits['big-red']['parts'] as $part) {
            self::assertGreaterThan(1, count($part['paint']));
            $faces = unpack('V', (string) file_get_contents(self::buildPath("models/prints/{$part['name']}.stl"), offset: 80, length: 4));
            self::assertSame($faces[1] ?? 0, array_sum($part['paint']), $part['name']);
        }

        // They're the same wherever it's parked.
        foreach (['town', 'street', 'loading-bay'] as $slug) {
            self::assertSame(array_column($kits['big-red']['parts'], 'paint', 'name'), array_column($kits[$slug]['parts'], 'paint', 'name'), $slug);
        }
    }

    /** One of its own, and not the rest of Tiny Tarmac's. */
    #[Test]
    public function thePrintsHaveTheirOwnShareImage(): void
    {
        self::assertStringContainsString('<meta property="og:image" content="https://games.trovster.com/img/tiny-tarmac/prints/og-image.jpg" />', self::page('/tiny-tarmac/prints'));
        self::assertSame([1200, 630], array_slice(getimagesize(self::buildPath('img/tiny-tarmac/prints/og-image.jpg')) ?: [], 0, 2));

        // It says how many drawings there are, in words, so change both of these together.
        self::assertSame(11, substr_count(self::page('/tiny-tarmac/prints'), '<dt>Drawing</dt>'));
        self::assertStringContainsString('<dt>Drawings</dt><dd>Eleven</dd>', (string) file_get_contents('resources/images/prints-og.html'));
    }

    /** With Big Red's sheet, which says the same along the bottom as the one on their own page. */
    #[Test]
    public function theTinyTarmacPageLinksToThePrints(): void
    {
        self::assertSame(1, preg_match('/<div id="prints" class="tiny-prints">.*?<\/section>/s', self::page('/tiny-tarmac'), $prints));
        self::assertStringContainsString('<a href="https://games.trovster.com/tiny-tarmac/prints"', $prints[0]);
        self::assertSame(3, substr_count($prints[0], '<figcaption>'));
        $details = static fn (string $html): array => preg_match_all('/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/', $html, $found) > 0 ? array_combine($found[1], $found[2]) : [];
        preg_match('/<article id="big-red".*?<\/article>/s', self::page('/tiny-tarmac/prints'), $sheet);
        self::assertSame(['Drawing', 'Kind', 'Scale', 'Size', 'Printing', 'Plastic'], array_keys($details($prints[0])));
        self::assertSame($details($sheet[0]), $details($prints[0]));

        foreach (['print__parts', 'print__slider', 'print__stage'] as $class) {
            self::assertStringNotContainsString($class, $prints[0]);
        }
    }
}
