<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Str;

final class Asset
{
    /** A Vite entry's URL: the dev server's while `npm run dev` runs, otherwise the built file's under the base URL. */
    public static function vite(string $entry): string
    {
        $url = vite($entry);

        return Str::isUrl($url) ? $url : url($url);
    }
}
