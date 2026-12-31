{{-- One of the press kit's wallpapers, on a computer with a phone in front of it. --}}
@php($screen = static fn (string $kind, int $width): string => url("img/tiny-tarmac/press-kit/{$slug}-{$kind}-{$width}.webp"))
<div class="wallpaper">
    <img src="{{ $screen('desktop', 600) }}" srcset="{{ $screen('desktop', 600) }} 600w, {{ $screen('desktop', 1200) }} 1200w" sizes="(min-width: 48rem) 33rem, calc(100vw - 3rem)" width="1200" height="675" alt="{{ $alt }}" loading="lazy" />
    <img src="{{ $screen('phone', 300) }}" srcset="{{ $screen('phone', 300) }} 300w, {{ $screen('phone', 600) }} 600w" sizes="6rem" width="300" height="650" alt="" loading="lazy" />
</div>
