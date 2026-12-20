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

    /** Without an image of its own, the page shares the one drawn at build time. */
    public bool $generated;

    public string $stylesheet;

    /** @param string $style The game's colours as CSS custom properties, set on the body so the whole page takes them. */
    public function __construct(
        public PageVariable $page,
        ?string $title = null,
        ?string $description = null,
        ?string $image = null,
        public string $style = '',
    ) {
        $this->title = $title ?? (string) $page->title;
        $this->description = $description ?? (string) $page->description;
        $this->generated = $image === null;
        $this->image = url($image ?? 'og-image.webp');
        $this->stylesheet = Asset::vite('resources/css/games.css');
    }

    public function render(): string
    {
        return 'components.layout';
    }
}
