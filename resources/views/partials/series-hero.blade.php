@if ($heading === 'h1')
{{-- The same as at the top of a game's page. scripts/series-artwork.mjs draws the artwork. --}}
<header class="game__hero">
    <img src="{{ url("img/{$slug}/artwork.webp") }}" srcset="{{ url("img/{$slug}/artwork-600.webp") }} 600w, {{ url("img/{$slug}/artwork-1200.webp") }} 1200w, {{ url("img/{$slug}/artwork.webp") }} 2400w" sizes="max(100vw, 48rem)" alt="" class="game__artwork" />
    <h1 class="game__logo game__logo--series"><img src="{{ url($logo) }}" alt="{{ $name }}" /></h1>
</header>
@else
{{-- The button below goes to the same place, so the keyboard skips the logo. --}}
<header class="series-hero series-hero--{{ $slug }}">
    <h2 class="series-hero__logo" id="{{ $slug }}-title"><a href="{{ url($slug) }}" tabindex="-1"><img src="{{ url($logo) }}" alt="{{ $name }}" loading="lazy" /></a></h2>
</header>
@endif
