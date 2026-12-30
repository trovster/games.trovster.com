@php($tarmacGames = $games->filter(fn ($game) => str_starts_with($game->getFilename(), 'tiny-tarmac')))
<x-layout :$page title="Tiny Tarmac | Games by Trevor Morris" description="One wobbly red truck, a town full of lampposts, and small roads. Deliveries, odd jobs, puzzles and racing, all in one little world. Free to play in the browser." image="img/tiny-tarmac/og-image.jpg" large-image style="--game-background: #26272d; --game-text: #fff6e4; --game-accent: #ffbe3d;">
<div class="tiny-landing">

@php(['' => $originals, '#odd-jobs' => $oddJobs, '#arcade' => $arcade, '#flat-out' => $flatOut, '#off-the-circuit' => $offCircuit] = $tarmacGames->groupBy(fn ($game) => $game->anchor())->all())
@include('partials.series-hero', ['slug' => 'tiny-tarmac', 'name' => 'Tiny Tarmac', 'logo' => 'img/tiny-tarmac/lettering.webp', 'heading' => 'h1'])

<section class="games" aria-labelledby="tiny-tarmac-title">
    <div class="series-introduction" data-models="{{ url('models') }}">
        <div>
            <h2 id="tiny-tarmac-title" class="title">Tiny Tarmac</h2>
            <p class="tagline">It all started with one lamppost.</p>
            <div class="games__summary">
                <p>
                    There was one truck, one small town, and one game about not hitting things. Then the truck found
                    other work, the depot needed a hand with the boxes, and somebody closed the roads for a race.
                    Now there are {{ $tarmacGames->count() }} games, in four sections, and more on the way.
                </p>
                <p>
                    They all share the same small roads, so start anywhere.
                    <strong>Just don’t park on the grass.</strong>
                </p>
            </div>
        </div>

        {{-- js/characters.js swaps the picture for the truck itself, which you can turn, like the Sewniverse's characters. --}}
        <div class="characters__stage big-red" data-character="truck" data-name="Big Red" data-front="-0.7">
            <img src="{{ url('img/characters/truck.webp') }}" alt="Big Red, a big red truck with five parcels piled on the back." width="560" height="560" draggable="false" />
        </div>
    </div>

    <ul class="tiny-sections">
        @foreach ([
            ['originals', 'The Originals', 'One wobbly red truck, too many boxes, and a town full of lampposts. This is where it all began.', $originals, '#6f231d', '#df3b30'],
            ['odd-jobs', 'Odd Jobs', 'The same truck, with stranger loads: sheep, elephants, dinosaurs, and a delivery to the moon.', $oddJobs, '#4f3f22', '#ffbe3d'],
            ['arcade', 'The Arcade', 'Puzzles from the rest of the job. Pack the truck, sort the parcels, and build the bridge.', $arcade, '#2a2350', '#8f7fe8'],
            ['flat-out', 'Flat Out', 'No boxes, and no brakes to speak of. Racing, on the road, in the mud and over other people’s cars.', $flatOut->concat($offCircuit), '#12382c', '#3fae7a'],
        ] as [$anchor, $name, $about, $items, $colour, $line])
        <li>
            <a href="#{{ $anchor }}" style="--section-background: {{ $colour }}; --section-line: {{ $line }}">
                <strong>{{ $name }}</strong>
                <span>{{ $about }}</span>
                <small>{{ $items->count() }} {{ \Illuminate\Support\Str::plural('game', $items) }}</small>
            </a>
        </li>
        @endforeach
    </ul>
</section>

{{-- js/truck.js draws what's on each of these: the truck, which drives to the other end of the road and back, the parcels on the belt, and the cars on the race track. --}}
<button type="button" class="truck" data-model="{{ url('models/truck.glb') }}" aria-label="Send the truck to the other end of the road">
    <canvas></canvas>
</button>

<section id="originals" class="games" aria-labelledby="originals-title">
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
            empty, and dinosaurs to feed without waking the big one. There’s even a round on the moon. It’s the
            same truck, and it’s just as hard to steer.
        </p>
    </div>

    <div class="games__grid">
        @foreach ($oddJobs as $game)
        @include('partials.tarmac-game-card')
        @endforeach
    </div>
</section>

<button type="button" class="truck truck--belt" data-model="{{ url('models/parcels.glb') }}" aria-label="Run the conveyor belt">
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
            wheels on the kerbs to fill your boost.
        </p>
        <p>
            Choose your rivals before you start. Polite ones wait for you, pushy ones use a gap, and rude ones make
            a gap. There’s a star for beating each. <strong>Ready when you are…</strong>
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

{{-- Flat Out's other games, in its colour and counted with it, until there are enough of them for a section each. --}}
<section id="off-the-circuit" class="games" aria-labelledby="off-the-circuit-title">
    <h2 id="off-the-circuit-title" class="title">Off the Circuit</h2>
    <p class="tagline">Not a lap between them.</p>
    @include('partials.game-icons', ['items' => $offCircuit, 'label' => 'Off the Circuit games'])

    @foreach ($offCircuit as $game)
    <article class="series-game">
        @include('partials.tarmac-game-card')
        <div class="series-game__introduction">
            <h3>{{ $game->name() }}</h3>
            <p class="series-game__summary">{{ $game->subtitle() }}</p>
            {!! $game->shortIntroduction() !!}
        </div>
    </article>
    @endforeach

    @include('partials.series-navigation')
</section>
</div>

@push('scripts')
    <script type="module" src="{{ \App\Support\Asset::vite('resources/js/truck.js') }}"></script>
    <script type="module" src="{{ \App\Support\Asset::vite('resources/js/characters.js') }}"></script>
@endpush

</x-layout>
