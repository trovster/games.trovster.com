<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Collection;

final class GameStyle
{
    /** The game's own colours as CSS custom properties, e.g. `--game-background: #3b2a6b;`. Only hex colours are kept. */
    public static function fromColours(mixed $colours): string
    {
        return Collection::make(is_iterable($colours) ? $colours : [])
            ->only(['background', 'text', 'accent'])
            ->filter(static fn (mixed $colour): bool => is_string($colour) && preg_match('/^#[0-9a-f]{3,8}$/i', $colour) === 1)
            ->map(static fn (string $colour, string $name): string => "--game-{$name}: {$colour};")
            ->implode(' ');
    }
}
