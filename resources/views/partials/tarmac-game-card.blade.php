<a href="{{ rtrim($game->getUrl(), '/') }}" class="game-card" style="{{ $game->style() }}">
    <span class="game-card__artwork">
        <img src="{{ url($game->artwork) }}" srcset="{{ $game->artworkSrcset() }}" sizes="(min-width: 72rem) 33rem, (min-width: 45rem) calc(50vw - 3.5rem), calc(100vw - 4rem)" alt="" loading="lazy" />
    </span>
    <img src="{{ url($game->logo) }}" alt="{{ $game->title }}" class="game-card__logo" loading="lazy" />
    {{-- The other logos have it already. --}}
    @if ($game->anchor() === '#odd-jobs')
    <span class="game-card__name" aria-hidden="true">{{ $game->name() }}</span>
    @endif
</a>
