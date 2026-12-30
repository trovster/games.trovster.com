<ul @class(['games__icons', 'games__icons--six' => $items->count() === 6]) aria-label="{{ $label }}">
    @foreach ($items as $game)
    <li>
        <a href="{{ rtrim($game->getUrl(), '/') }}" title="{{ $game->title }}">
            <img src="{{ url(dirname($game->logo).'/icon.webp') }}" alt="{{ $game->title }}" width="128" height="128" loading="lazy" />
        </a>
    </li>
    @endforeach
</ul>
