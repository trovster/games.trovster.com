<?php

declare(strict_types=1);

namespace App\View\Components;

use Illuminate\View\Component;
use TightenCo\Jigsaw\PageVariable;

final class Meta extends Component
{
    public string $url;

    public string $imageType;

    public function __construct(
        public PageVariable $page,
        public string $title,
        public string $description,
        public string $image,
        public bool $largeImage = false,
    ) {
        $this->url = rtrim((string) $page->getUrl(), '/');
        $this->imageType = str_ends_with($image, '.jpg') ? 'image/jpeg' : 'image/webp';
    }

    public function render(): string
    {
        return 'components.meta';
    }
}
