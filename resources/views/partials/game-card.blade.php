<a href="{{ rtrim($game->getUrl(), '/') }}" class="game-card" style="{{ $game->style() }}" data-categories="{{ collect($game->categories)->implode(',') }}">
    <span class="game-card__artwork">
        <img src="{{ url($game->artwork) }}" srcset="{{ $game->artworkSrcset() }}" sizes="{{ isset($wide) ? '(min-width: 87.5rem) calc(33.3vw - 3.3rem), ' : '' }}(min-width: 57rem) 33rem, calc(100vw - 4rem)" alt="" />
    </span>
    <img src="{{ url($game->logo) }}" alt="{{ $game->title }}" @class(['game-card__logo', "game-card__logo--{$game->logoPosition}" => $game->logoPosition]) />
</a>
