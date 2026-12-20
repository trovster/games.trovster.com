<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Str;

final class Summary
{
    /** Rendered content as one plain line for a meta description, entities decoded so Blade escapes them once. */
    public static function fromHtml(string $html, int $limit = 255): string
    {
        $text = html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return Str::limit(Str::squish($text), $limit, '…');
    }
}
