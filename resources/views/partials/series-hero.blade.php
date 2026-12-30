<header @class(['series-hero', 'series-hero--page' => $heading === 'h1', "series-hero--{$slug}"])>
    @if ($heading === 'h1')
    <h1 class="series-hero__logo"><img src="{{ url($logo) }}" alt="{{ $name }}" /></h1>
    @else
    <h2 class="series-hero__logo" id="{{ $slug }}-title"><a href="{{ url($slug) }}"><img src="{{ url($logo) }}" alt="{{ $name }}" loading="lazy" /></a></h2>
    @endif
</header>
