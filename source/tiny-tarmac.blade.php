@php($tarmacGames = $games->filter(fn ($game) => str_starts_with($game->getFilename(), 'tiny-tarmac')))
<x-layout :$page title="Tiny Tarmac | Games by Trevor Morris" description="A big red truck, tiny tarmac. Driving and puzzle games, playable in the browser." image="/img/games/tiny-tarmac/og-image.jpg" style="--game-background: #26272d; --game-text: #fff6e4; --game-accent: #ffbe3d;">
<div class="tiny-landing">

@php(['' => $originals, '#odd-jobs' => $oddJobs, '#arcade' => $arcade, '#flat-out' => $flatOut, '#beyond-the-map' => $beyond] = $tarmacGames->groupBy(fn ($game) => $game->anchor())->all())
@include('partials.series-hero', ['slug' => 'tiny-tarmac', 'name' => 'Tiny Tarmac', 'logo' => 'img/tiny-tarmac/lettering.webp', 'heading' => 'h1'])

<section class="games" aria-labelledby="originals-title">
    <h2 id="originals-title" class="title">The Originals</h2>
    <p class="tagline">A big red truck, tiny tarmac.</p>
    @include('partials.game-icons', ['items' => $originals, 'label' => 'The original games'])
    <div class="games__summary">
        <p>
            You drive a big wobbly red truck and you’ve got a job to do – pick up parcels and make deliveries.
            Every box you load makes it lean further, so a swerve that was safe when it was empty will flatten a
            lamppost when it’s full. Collect the boxes, follow the arrow, and keep the bill down.
            Just remember, <strong>mind the lamppost…</strong>
        </p>
    </div>

    @foreach ($originals as $game)
    <article class="series-game">
        @include('partials.tarmac-game-card')
        <div class="series-game__introduction">
            <h3>{{ $game->name() }}</h3>
            <p class="series-game__summary">{{ $game->subtitle() }}</p>
            {!! $game->introduction() !!}
        </div>
    </article>
    @endforeach
</section>

<section id="odd-jobs" class="games" aria-labelledby="odd-jobs-title">
    <h2 id="odd-jobs-title" class="title">Odd Jobs</h2>
    <p class="tagline">Same truck. Stranger loads.</p>
    @include('partials.game-icons', ['items' => $oddJobs, 'label' => 'Odd Jobs games'])
    <div class="games__summary">
        <p>
            There’s work at an airport, a movie studio, a circus, a harbour and a farm, snow to clear, bins to
            empty, and the odd bank job. There’s even a round on the moon. It’s the same truck, and
            it’s just as hard to steer.
        </p>
    </div>

    <div class="games__grid">
        @foreach ($oddJobs as $game)
        @include('partials.tarmac-game-card')
        @endforeach
    </div>
</section>

{{-- js/truck.js loads the truck, and drives it to the other end of the road and back, or round the race track. --}}
<button type="button" class="truck" data-model="{{ url('models/truck.glb') }}" aria-label="Send the truck to the other end of the road">
    <canvas></canvas>
</button>

<section id="arcade" class="games" aria-labelledby="arcade-title">
    <h2 id="arcade-title" class="title">The Arcade</h2>
    <p class="tagline">There’s more than just driving.</p>
    @include('partials.game-icons', ['items' => $arcade, 'label' => 'Arcade games'])
    <div class="games__summary">
        <p>
            Somebody has to pack the truck, somebody has to sort the boxes in the middle of the night,
            somebody has to build the bridge, and somebody has to find out who the boxes were for. These smaller
            games are about the rest of the job.
        </p>
        <p>
            Fill a truck as full as you dare in Stack &amp; Send, before it all comes out over the tailgate.
            Run the depot from ten at night until sunrise in Night Sort, through fog, a rush and a power
            cut. Get a truck over the river in Weak Bridge, on a council budget, and watch the beams go red.
            Or take your time in Return to Sender, with one street, twelve very late parcels, and
            labels that nobody can read. <strong>Which shift do you want?</strong>
        </p>
    </div>

    <div class="games__grid">
        @foreach ($arcade as $game)
        @include('partials.tarmac-game-card')
        @endforeach
    </div>
</section>

<button type="button" class="truck truck--race" data-model="{{ url('models/truck.glb') }}" data-cars="{{ url('models/flat-out.glb') }}" aria-label="Send the cars round the track">
    <canvas></canvas>
</button>

<section id="flat-out" class="games" aria-labelledby="flat-out-title">
    <h2 id="flat-out-title" class="title">Flat Out</h2>
    <p class="tagline">Same small roads. Far less caution.</p>
    @include('partials.game-icons', ['items' => $flatOut, 'label' => 'Flat Out games'])
    <div class="games__summary">
        <p>
            No boxes and nobody waiting in for a parcel. These are racing games, where the lampposts are
            behind a barrier and the only thing to deliver is an apology.
        </p>
        <p>
            Kerb Appeal is first off the line: six sports cars, and a city that’s shut for the afternoon. Put two
            wheels on the kerbs to fill your boost. <strong>Ready when you are…</strong>
        </p>
    </div>

    <div class="games__grid">
        @foreach ($flatOut as $game)
        @include('partials.tarmac-game-card')
        @endforeach
        @foreach ($page->flatOut as $race)
        @include('partials.tarmac-race-card')
        @endforeach
    </div>
</section>

<section id="beyond-the-map" class="games" aria-labelledby="beyond-the-map-title">
    <h2 id="beyond-the-map-title" class="title">Beyond the Map</h2>
    <p class="tagline">The road ends. Keep going.</p>
    @include('partials.game-icons', ['items' => $beyond, 'label' => 'Beyond the Map'])

    @foreach ($beyond as $game)
    <article class="series-game">
        @include('partials.tarmac-game-card')
        <div class="series-game__introduction">
            <h3>{{ $game->name() }}</h3>
            <p class="series-game__summary">{{ $game->subtitle() }}</p>
            {!! $game->introduction() !!}
        </div>
    </article>
    @endforeach

    @include('partials.series-navigation')
</section>
</div>

@push('scripts')
    <script type="module" src="{{ \App\Support\Asset::vite('resources/js/truck.js') }}"></script>
@endpush

</x-layout>
