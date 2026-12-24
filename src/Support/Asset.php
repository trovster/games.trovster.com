<?php

declare(strict_types=1);

namespace App\Support;

final class Asset
{
    public static function usesViteDevServer(): bool
    {
        return getenv('JIGSAW_VITE_DEV') === '1';
    }

    public static function vite(string $entry): string
    {
        return self::usesViteDevServer() ? '/' . $entry : url(vite($entry));
    }
}
