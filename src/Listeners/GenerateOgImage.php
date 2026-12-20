<?php

declare(strict_types=1);

namespace App\Listeners;

use Intervention\Image\Alignment;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\Format;
use Intervention\Image\Geometry\Factories\CircleFactory;
use Intervention\Image\Geometry\Factories\RectangleFactory;
use Intervention\Image\ImageManager;
use Intervention\Image\Interfaces\ImageInterface;
use Intervention\Image\Interfaces\ImageManagerInterface;
use Intervention\Image\Typography\Font;
use Intervention\Image\Typography\FontFactory;
use TightenCo\Jigsaw\Jigsaw;

/** The share image for the games site, written to `og-image.webp`: the headline beside the first two games' cards, as on the home page. */
final class GenerateOgImage
{
    private const int WIDTH = 1200;
    private const int HEIGHT = 630;
    private const string INK = '#222222';
    private const string PAPER = '#f2f2e8';
    private const int CARD_WIDTH = 480;
    private const int CARD_HEIGHT = 240;
    private const int GAP = 24;
    private const string BUTTON = '#f4b84e';
    private const int BUTTON_RADIUS = 8;

    /** The plate shows around the artwork, as on the home page. */
    private const int PLATE = 8;

    private const string DOMAIN = 'games.trovster.com';

    private ImageManagerInterface $manager;

    private ImageInterface $image;

    private string $font;

    private string $fontBold;

    public function handle(Jigsaw $jigsaw): void
    {
        $source = $jigsaw->getSourcePath();

        $this->manager = ImageManager::usingDriver(Driver::class);
        $this->font = dirname(__DIR__, 2) . '/resources/fonts/Gilroy-Light.woff';
        $this->fontBold = dirname(__DIR__, 2) . '/resources/fonts/Gilroy-Black.woff';
        $this->image = $this->manager->createImage(self::WIDTH, self::HEIGHT)->fill(self::PAPER);

        $this->addTitle();
        $this->addCards($source, $jigsaw->getCollection('games')->take(2)->all());
        $this->text(self::DOMAIN, 64, 566, 23);

        file_put_contents(
            $jigsaw->getDestinationPath() . '/og-image.webp',
            (string) $this->image->encodeUsingFormat(Format::WEBP, quality: 90, strip: true)
        );
    }

    /** The header's badge, TM in a box, then the home page's headline. */
    private function addTitle(): void
    {
        $this->rectangle(64, 48, 52, 52, self::INK);
        $this->rectangle(68, 52, 44, 44, self::PAPER);
        $this->image->text('TM', 90, 74, function (FontFactory $font): void {
            $font->filename($this->fontBold);
            $font->size(23);
            $font->color(self::INK);
            $font->align(Alignment::CENTER, Alignment::CENTER);
        });

        $this->text('GAMES', 130, 54, 22, bold: true);
        $this->text('AI-BUILT', 130, 82, 16);

        $this->text('Small games.', 64, 190, 56, bold: true);
        $this->text('Playable in', 64, 260, 66);
        $this->text('the browser.', 64, 330, 66);

        $this->button('JOIN THE FUN', 64, 420, 240, 65);
    }

    /**
     * The first two games' cards, stacked on the right: artwork on a plate, the logo over it.
     *
     * @param  array<array-key, object>  $games
     */
    private function addCards(string $source, array $games): void
    {
        $x = self::WIDTH - 64 - self::CARD_WIDTH;
        $y = intdiv(self::HEIGHT - (2 * self::CARD_HEIGHT + self::GAP), 2);

        foreach ($games as $game) {
            $this->card($source . $game->artwork, $source . $game->logo, $x, $y);

            $y += self::CARD_HEIGHT + self::GAP;
        }
    }

    private function card(string $artworkPath, string $logoPath, int $x, int $y): void
    {
        $artwork = $this->manager->decode($artworkPath)->cover(
            self::CARD_WIDTH - 2 * self::PLATE,
            self::CARD_HEIGHT - 2 * self::PLATE
        );

        $logo = $this->manager->decode($logoPath)->scaleDown(
            intval(self::CARD_WIDTH * 0.6),
            self::CARD_HEIGHT - 4 * self::PLATE
        );

        $this->rectangle($x, $y, self::CARD_WIDTH, self::CARD_HEIGHT, self::INK);
        $this->image->insert($artwork, $x + self::PLATE, $y + self::PLATE);
        $this->image->insert(
            $logo,
            $x + intdiv(self::CARD_WIDTH - $logo->width(), 2),
            $y + intdiv(self::CARD_HEIGHT - $logo->height(), 2)
        );
    }

    /** A rounded button: two crossed rectangles with a circle in each corner, the label centred on it. */
    private function button(string $label, int $x, int $y, int $width, int $height): void
    {
        $radius = self::BUTTON_RADIUS;

        $this->rectangle($x + $radius, $y, $width - 2 * $radius, $height, self::BUTTON);
        $this->rectangle($x, $y + $radius, $width, $height - 2 * $radius, self::BUTTON);

        $corners = [
            [$x + $radius, $y + $radius],
            [$x + $width - $radius - 1, $y + $radius],
            [$x + $radius, $y + $height - $radius - 1],
            [$x + $width - $radius - 1, $y + $height - $radius - 1],
        ];

        foreach ($corners as [$cornerX, $cornerY]) {
            $this->image->drawCircle(static function (CircleFactory $circle) use ($cornerX, $cornerY, $radius): void {
                $circle->at($cornerX, $cornerY)->radius($radius)->background(self::BUTTON);
            });
        }

        // The font cannot track letters, so each is measured and drawn apart from the last.
        $size = 26;
        $tracking = 3;
        $letters = mb_str_split($label);
        $font = (new Font($this->fontBold))->setSize($size);
        $fonts = $this->image->driver()->fontProcessor();
        $widths = array_map(static fn (string $letter): int => $fonts->boxSize($letter, $font)->width(), $letters);
        $letterX = $x + intdiv($width - array_sum($widths) - $tracking * (count($letters) - 1), 2);

        foreach ($letters as $index => $letter) {
            $this->image->text(
                $letter,
                $letterX,
                $y + intdiv($height, 2),
                function (FontFactory $font) use ($size): void {
                    $font->filename($this->fontBold);
                    $font->size($size);
                    $font->color(self::INK);
                    $font->align(Alignment::LEFT, Alignment::CENTER);
                }
            );

            $letterX += $widths[$index] + $tracking;
        }
    }

    private function rectangle(int $x, int $y, int $width, int $height, string $colour): void
    {
        $this->image->drawRectangle(
            static function (RectangleFactory $rectangle) use ($x, $y, $width, $height, $colour): void {
                // A rectangle covers one pixel more than its size.
                $rectangle->at($x, $y)->size($width - 1, $height - 1)->background($colour);
            }
        );
    }

    private function text(string $text, int $x, int $y, int $size, bool $bold = false): void
    {
        $this->image->text($text, $x, $y, function (FontFactory $font) use ($size, $bold): void {
            $font->filename($bold ? $this->fontBold : $this->font);
            $font->size($size);
            $font->color(self::INK);
            $font->align(Alignment::LEFT, Alignment::TOP);
        });
    }
}
