<?php

declare(strict_types=1);

namespace Tests\Feature;

use PHPUnit\Framework\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** The built `testing` site, as `tests/bootstrap.php` leaves it. */
    protected static function buildPath(string $path = ''): string
    {
        return dirname(__DIR__, 2) . '/build_testing/' . ltrim($path, '/');
    }

    /** A built page's HTML, by its URL path. */
    protected static function page(string $path): string
    {
        $file = self::buildPath(trim($path, '/') . '/index.html');

        self::assertFileExists($file);

        return (string) file_get_contents($file);
    }
}
