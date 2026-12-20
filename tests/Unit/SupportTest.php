<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\GameStyle;
use App\Support\Icon;
use App\Support\Screenshots;
use App\Support\Summary;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use RuntimeException;

final class SupportTest extends TestCase
{
    #[Test]
    public function styleKeepsOnlyKnownHexColours(): void
    {
        self::assertSame('--game-background: #3b2a6b; --game-accent: #FF9A1F;', GameStyle::fromColours([
            'background' => '#3b2a6b',
            'text' => 'red; background-image: url(x)',
            'accent' => '#FF9A1F',
            'border' => '#000000',
        ]));
        self::assertSame('', GameStyle::fromColours(null));
    }

    #[Test]
    public function screenshotsNeedAnImageAndCanBeSwitchedOff(): void
    {
        self::assertSame([
            [
                'image' => '/img/games/example/screenshot-1.webp',
                'alt' => 'Racing',
                'caption' => '',
            ],
        ], Screenshots::normalise([
            ['image' => '/img/games/example/screenshot-1.webp', 'alt' => 'Racing'],
            ['image' => '', 'alt' => 'Missing image'],
            ['image' => '/img/games/example/screenshot-2.webp', 'enabled' => false],
        ]));
        self::assertSame([], Screenshots::normalise(null));
    }

    #[Test]
    public function summaryIsPlainTextCutToLength(): void
    {
        self::assertSame('Game content & more.', Summary::fromHtml("<p>Game <strong>content</strong>\n &amp; more.</p>"));
        self::assertSame('abcde…', Summary::fromHtml('<p>abcdefghij</p>', 5));
    }

    #[Test]
    public function iconIsInlinedWithTheHugeiconAttributes(): void
    {
        self::assertStringStartsWith('<svg width="26" height="26" class="icon hugeicon" xmlns="http://www.w3.org/2000/svg"', Icon::svg('github'));
    }

    #[Test]
    public function unknownIconFails(): void
    {
        $this->expectException(RuntimeException::class);

        Icon::svg('o-film');
    }
}
