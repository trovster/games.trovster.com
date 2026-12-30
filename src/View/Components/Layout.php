<?php

declare(strict_types=1);

namespace App\View\Components;

use App\Support\Asset;
use Illuminate\View\Component;
use TightenCo\Jigsaw\PageVariable;

final class Layout extends Component
{
    public string $title;

    public string $description;

    public string $image;

    /** The share image is 1200×630 and worth the large card, as the one drawn at build time is, which a page without its own shares. */
    public bool $largeImage;

    public string $stylesheet;

    /** @param string $style The game's colours as CSS custom properties, set on the body so the whole page takes them. */
    public function __construct(
        public PageVariable $page,
        ?string $title = null,
        ?string $description = null,
        ?string $image = null,
        public string $style = '',
        bool $largeImage = false,
    ) {
        $this->title = $title ?? (string) $page->title;
        $this->description = $description ?? (string) $page->description;
        $this->largeImage = $largeImage || $image === null;
        $this->image = url($image ?? 'og-image.webp');
        $this->stylesheet = Asset::vite('resources/css/games.css');
    }

    public function render(): string
    {
        return 'components.layout';
    }
}
