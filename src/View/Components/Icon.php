<?php

declare(strict_types=1);

namespace App\View\Components;

use Illuminate\Support\HtmlString;
use Illuminate\View\Component;
use RuntimeException;

/** A Hugeicon, inlined. Hugeicons are the only set, so names carry no prefix. Copy new ones from trovster.com's `storage/app/hugeicons`. */
final class Icon extends Component
{
    public function __construct(public string $name) {}

    public static function path(string $name): string
    {
        return dirname(__DIR__, 3) . "/resources/icons/{$name}.svg";
    }

    /** The SVG, with the same attributes blade-icons gives the `huge` set on trovster.com. */
    public function render(): HtmlString
    {
        $path = self::path($this->name);

        if (preg_match('/^[a-z0-9-]+$/', $this->name) !== 1 || ! is_file($path)) {
            throw new RuntimeException("Unknown icon [{$this->name}]: add {$this->name}.svg to resources/icons.");
        }

        return new HtmlString(trim(preg_replace('/^<svg/', '<svg width="26" height="26" class="icon hugeicon"', (string) file_get_contents($path), 1) ?? ''));
    }
}
