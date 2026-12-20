<?php

declare(strict_types=1);

namespace App\Support;

use RuntimeException;

final class Icon
{
    /** Hugeicons are the only set, so names carry no prefix. Copy new ones from trovster.com's `storage/app/hugeicons`. */
    public static function path(string $name): string
    {
        return dirname(__DIR__, 2) . "/source/_assets/icons/{$name}.svg";
    }

    /** The icon inlined, with the same attributes blade-icons gives the `huge` set on trovster.com. */
    public static function svg(string $name): string
    {
        $path = self::path($name);

        if (preg_match('/^[a-z0-9-]+$/', $name) !== 1 || ! is_file($path)) {
            throw new RuntimeException("Unknown icon [{$name}]: add {$name}.svg to source/_assets/icons.");
        }

        return trim(preg_replace('/^<svg/', '<svg width="26" height="26" class="icon hugeicon"', (string) file_get_contents($path), 1) ?? '');
    }
}
