<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\GameStyle;
use App\Support\Screenshots;
use App\Support\Summary;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;

final class SupportTest extends TestCase
{
    #[Test]
    public function styleKeepsOnlyKnownHexColours(): void
    {
        self::assertSame('--game-background: #3b2a6b; --game-accent: #FF9A1F; --game-border: #000000;', GameStyle::fromColours([
            'background' => '#3b2a6b',
            'text' => 'red; background-image: url(x)',
            'accent' => '#FF9A1F',
            'border' => '#000000',
            'shadow' => '#000000',
        ]));
        self::assertSame('', GameStyle::fromColours(null));
    }

    #[Test]
    public function logoScaleIsAPositiveNumber(): void
    {
        self::assertSame('--game-logo-scale: 1.4;', GameStyle::logoScale(1.4));
        self::assertSame('--game-logo-scale: 2;', GameStyle::logoScale('2'));
        self::assertSame('', GameStyle::logoScale(null));
        self::assertSame('', GameStyle::logoScale(0));
        self::assertSame('', GameStyle::logoScale('1; color: red'));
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
}
