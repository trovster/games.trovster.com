<ul class="games__icons" aria-label="{{ $label }}">
    @foreach ($items as $game)
    <li>
        <a href="{{ rtrim($game->getUrl(), '/') }}" title="{{ $game->title }}">
            <img src="{{ url(dirname($game->logo).'/icon.webp') }}" alt="{{ $game->title }}" width="64" height="64" loading="lazy" />
        </a>
    </li>
    @endforeach
</ul>
