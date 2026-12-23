@php([$sewniverse, $others] = $games->partition(fn ($game) => $game->sewniverse === true))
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

        <nav class="games__universes" aria-label="Universes">
            <a href="#sewniverse" class="felt-button">Sewniverse</a>
        </nav>

        <fieldset class="games__filter" aria-label="Type of game">
            @foreach ($others->flatMap(fn ($game) => collect($game->categories))->unique()->prepend('All') as $category)
            {{-- autocomplete="off" stops a reload from restoring a choice that the cards no longer show. --}}
            <label>
                <input type="radio" name="category" value="{{ $loop->first ? '' : $category }}" autocomplete="off" @checked($loop->first) />
                {{ $category }}
            </label>
            @endforeach
        </fieldset>

        <div class="games__lists">
            <div class="games__grid">
                @foreach ($others as $game)
                @include('partials.game-card')
                @endforeach
            </div>

            <section id="sewniverse" class="games__sewniverse" aria-labelledby="sewniverse-title">
                <h2 id="sewniverse-title">The Sewniverse: <em>Where Every Thread Leads Somewhere</em></h2>
                <div class="games__summary">
                    <p>
                        Welcome to a universe made by hand, from felt, wool, buttons and a lot of thread.
                        Its planets are corduroy, its hills are knitted, and its stars hang on strings.
                        Every game here explores a new corner of it.
                    </p>
                    <p>
                        Meet Thimble, a small, sturdy and very brave rocket; Bob, a boy with an enormous head and a
                        long way to climb; Patch, a scruffy puppy chasing a runaway stitch; and Spool, a robot with one
                        big eye and a tin cannon. The prickly hedgehog and the cheeky alien are out of the sewing box
                        too, so give everyone a turn. There are more games to come.
                        <strong>Follow the thread…</strong>
                        or <a href="#sewniverse-characters">meet the characters</a>.
                    </p>
                </div>

                <div class="games__grid">
                    @foreach ($sewniverse as $game)
                    @include('partials.game-card')
                    @endforeach
                </div>

                @include('partials.characters')
            </section>
        </div>
    </section>

    <div class="games-tiles games-tiles--bottom"></div>

    @push('scripts')
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/filter.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/characters.js') }}"></script>
    @endpush
</x-layout>
