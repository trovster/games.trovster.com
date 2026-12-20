<?php

declare(strict_types=1);

namespace App\View\Components;

use Illuminate\View\Component;
use TightenCo\Jigsaw\PageVariable;

final class Meta extends Component
{
    public string $url;

    /** @param bool $generated The share image is one drawn at build time, so 1200×630 and worth the large card. */
    public function __construct(
        public PageVariable $page,
        public string $title,
        public string $description,
        public string $image,
        public bool $generated = false,
    ) {
        $this->url = rtrim((string) $page->getUrl(), '/');
    }

    public function render(): string
    {
        return 'components.meta';
    }
}
