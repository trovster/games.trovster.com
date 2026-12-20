<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Collection;

final class Screenshots
{
    /**
     * Screenshots with an image that are not switched off, with every key filled in.
     *
     * @return list<array{image: string, alt: string, caption: string}>
     */
    public static function normalise(mixed $screenshots): array
    {
        return Collection::make(is_iterable($screenshots) ? $screenshots : [])
            ->map(static fn (mixed $screenshot): array => Collection::make(is_iterable($screenshot) ? $screenshot : [])->all())
            ->filter(static fn (array $screenshot): bool => trim((string) ($screenshot['image'] ?? '')) !== '')
            ->filter(static fn (array $screenshot): bool => (bool) ($screenshot['enabled'] ?? true))
            ->map(static fn (array $screenshot): array => [
                'image' => (string) $screenshot['image'],
                'alt' => (string) ($screenshot['alt'] ?? ''),
                'caption' => (string) ($screenshot['caption'] ?? ''),
            ])
            ->values()
            ->all();
    }
}
