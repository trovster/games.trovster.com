<x-layout :$page>
    <section class="games" aria-labelledby="games-title">
        <h1 id="games-title">Small, fun games – <em>playable in the browser</em>.</h1>
        <div class="games__summary">
            <p>
                My son enjoys playing games on his iPad and has recently started to find online games.
                These games are fun, but also frustrating, and dangerous with adverts and popups.
            </p>
            <p>
                So, I turned to AI to build some games for him to play. These work in the browser,
                are installable as standalone apps, and even work offline.
                <strong>Give them a go…</strong>
            </p>
        </div>

        <div class="games__grid">
            @foreach ($games as $game)
            <a href="{{ rtrim($game->getUrl(), '/') }}" class="game-card" style="{{ $game->style() }}">
                <span class="game-card__artwork">
                    <img src="{{ url($game->artwork) }}" srcset="{{ $game->artworkSrcset() }}" sizes="(min-width: 57rem) 33rem, calc(100vw - 4rem)" alt="" />
                </span>
                <img src="{{ url($game->logo) }}" alt="{{ $game->title }}" @class(['game-card__logo', 'game-card__logo--top-left' => $game->logoPosition === 'top-left']) />
            </a>
            @endforeach
        </div>
    </section>
</x-layout>
