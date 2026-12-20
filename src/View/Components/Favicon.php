<?php

declare(strict_types=1);

namespace App\View\Components;

use App\Support\Asset;
use Illuminate\View\Component;

final class Favicon extends Component
{
    public string $script;

    public function __construct()
    {
        $this->script = Asset::vite('resources/js/favicon.js');
    }

    public function render(): string
    {
        return 'components.favicon';
    }
}
