@php([$sewniverse, $others] = $games->partition(fn ($game) => $game->sewniverse === true))
@php([$paperCraft, $others] = $others->partition(fn ($game) => $game->paperCraft === true))
@php([$tinyTarmac, $others] = $others->partition(fn ($game) => $game->tinyTarmac === true || str_starts_with($game->getFilename(), 'tiny-tarmac')))
@php([$dogAndDuffer, $others] = $others->partition(fn ($game) => $game->dogAndDuffer === true))
<x-layout :$page>
    <div class="games-tiles games-tiles--top"></div>

    <section class="games" aria-labelledby="games-title">
        <h1 id="games-title"><strong>Small games.</strong> <span>Playable in the browser.</span></h1>
        @include('partials.game-icons', ['items' => $others, 'label' => 'Games'])
        <div class="games__summary games__summary--intro">
            <p>
                My son enjoys playing games on his iPad, but the ones he finds online are often frustrating,
                and full of adverts and popups. So, I started making some for him instead. And then I couldn’t stop!
            </p>
            <p>
                There are now {{ $games->count() }} of them. Four series have worlds of their own, with {{ $games->count() - $others->count() }} games between them:
                <a href="{{ url('paper-craft') }}">Paper Craft</a> is folded out of scrap paper,
                <a href="{{ url('tiny-tarmac') }}">Tiny Tarmac</a> sends a wobbly red truck down very small roads,
                <a href="{{ url('dog-and-duffer') }}">The Dog &amp; Duffer</a> is a pub where nobody’s any good, and
                <a href="{{ url('sewniverse') }}">The Sewniverse</a> is stitched together from felt and wool.
                The other {{ $others->count() }} are one-off games: racing, sports, puzzles, and a few for when you’d rather not hurry.
            </p>
            <p>
                Every game starts with one of my own ideas, which I build up with AI into something he’ll want to play.
                There are no adverts and no popups. They work in the browser, install like apps, and even play offline.
                <strong>Give them a go…</strong>
            </p>
        </div>
    </section>

    @php($features = [
        ['slug' => 'paper-craft', 'count' => $paperCraft->count(), 'name' => 'Paper Craft', 'logo' => 'img/paper-craft/logo.webp', 'intro' => 'Scrap paper: fold it, crumple it, flick it, float it. Quiet little games set in the same school, with no timers and nothing to unlock.', 'tagline' => 'Make sure you don’t get detention.'],
        ['slug' => 'tiny-tarmac', 'count' => $tinyTarmac->count(), 'name' => 'Tiny Tarmac', 'logo' => 'img/tiny-tarmac/lettering.webp', 'intro' => 'A big wobbly red truck on small roads. Pick up parcels, make deliveries, take on odd jobs and try your hand at the arcade and racing games.', 'tagline' => 'Mind the lamppost.'],
        ['slug' => 'dog-and-duffer', 'count' => $dogAndDuffer->count(), 'name' => 'The Dog & Duffer', 'logo' => 'img/dog-and-duffer/logo.webp', 'intro' => 'A proper English pub, with a patterned carpet, a dog who’s better than you, and a game in every corner. Have a go, blame the cue, and have another.', 'tagline' => 'Nobody’s any good.'],
        ['slug' => 'sewniverse', 'count' => $sewniverse->count(), 'name' => 'The Sewniverse', 'logo' => 'img/sewniverse/logo.webp', 'intro' => 'A universe made by hand from felt, wool, buttons and a lot of thread. Meet its curious characters and explore a new corner in every game.', 'tagline' => 'Where every thread leads somewhere.'],
    ])
    <div class="series-features">
        @foreach ($features as $feature)
        <section id="{{ $feature['slug'] }}" class="series-feature series-feature--{{ $feature['slug'] }}" aria-labelledby="{{ $feature['slug'] }}-title">
            @include('partials.series-hero', [...$feature, 'heading' => 'h2'])
            <div class="series-feature__body">
                <p>{{ $feature['intro'] }}</p>
                <p class="series-feature__count">{{ $feature['count'] }} games</p>
                <a class="series-feature__button" href="{{ url($feature['slug']) }}">Explore {{ $feature['name'] }} <span aria-hidden="true"><x-icon name="arrow-right-02" /></span></a>
            </div>
        </section>
        @endforeach
    </div>

    <section id="more-games" class="games" aria-label="More games">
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
                @include('partials.game-card', ['wide' => true])
                @endforeach
            </div>
        </div>
    </section>

    <div class="games-tiles games-tiles--bottom"></div>

    @push('scripts')
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/filter.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/series-hero.js') }}"></script>
    @endpush
</x-layout>
