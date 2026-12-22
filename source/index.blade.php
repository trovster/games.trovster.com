<x-layout :$page>
    <div class="games-tiles games-tiles--top"></div>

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

        <fieldset class="games__filter" aria-label="Type of game">
            @foreach ($games->flatMap(fn ($game) => collect($game->categories))->unique()->prepend('All') as $category)
            {{-- autocomplete="off" stops a reload from restoring a choice that the cards no longer show. --}}
            <label>
                <input type="radio" name="category" value="{{ $loop->first ? '' : $category }}" autocomplete="off" @checked($loop->first) />
                {{ $category }}
            </label>
            @endforeach
        </fieldset>

        <div class="games__grid">
            @foreach ($games as $game)
            <a href="{{ rtrim($game->getUrl(), '/') }}" class="game-card" style="{{ $game->style() }}" data-categories="{{ collect($game->categories)->implode(',') }}">
                <span class="game-card__artwork">
                    <img src="{{ url($game->artwork) }}" srcset="{{ $game->artworkSrcset() }}" sizes="(min-width: 57rem) 33rem, calc(100vw - 4rem)" alt="" />
                </span>
                <img src="{{ url($game->logo) }}" alt="{{ $game->title }}" @class(['game-card__logo', "game-card__logo--{$game->logoPosition}" => $game->logoPosition]) />
            </a>
            @endforeach
        </div>
    </section>

    <div class="games-tiles games-tiles--bottom"></div>

    @push('scripts')
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/filter.js') }}"></script>
    @endpush
</x-layout>
