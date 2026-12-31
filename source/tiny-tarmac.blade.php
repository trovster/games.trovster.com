@php($tarmacGames = $games->filter(fn ($game) => str_starts_with($game->getFilename(), 'tiny-tarmac')))
@php($tinyTide = $games->filter(fn ($game) => $game->tinyTide === true))
@php($tinyTurbulence = $games->filter(fn ($game) => $game->tinyTurbulence === true))
<x-layout :$page title="Tiny Tarmac | Games by Trevor Morris" description="One wobbly red truck, a town full of lampposts, and small roads. Deliveries, odd jobs, puzzles and racing, all in one little world. Free to play in the browser." image="img/tiny-tarmac/og-image.jpg" large-image style="--game-background: #26272d; --game-text: #fff6e4; --game-accent: #ffbe3d;">
<div class="tiny-landing">

@php(['' => $originals, '#odd-jobs' => $oddJobs, '#arcade' => $arcade, '#flat-out' => $flatOut, '#off-the-circuit' => $offCircuit, '#two-wheels' => $twoWheels] = $tarmacGames->groupBy(fn ($game) => $game->anchor())->all())
@include('partials.series-hero', ['slug' => 'tiny-tarmac', 'name' => 'Tiny Tarmac', 'logo' => 'img/tiny-tarmac/lettering.webp', 'heading' => 'h1'])

<section class="games" aria-labelledby="tiny-tarmac-title">
    <div class="series-introduction" data-models="{{ url('models') }}">
        <div>
            <h2 id="tiny-tarmac-title" class="title">Tiny Tarmac</h2>
            <p class="tagline">It all started with a big red truck &amp; a lamppost.</p>
            <div class="games__summary">
                <p>
                    There was one truck, called Big Red, one small town, and one game about not hitting things. Then
                    Big Red found other work, the depot needed a hand with the boxes, and somebody closed the roads for a race.
                    Now there are {{ $tarmacGames->count() + $tinyTide->count() + $tinyTurbulence->count() }} games, in six sections, some of them at sea and some in the air.
                </p>
                <p>
                    They all share the same small roads, so start anywhere.
                    <strong>Just don’t park on the grass.</strong>
                </p>
            </div>
        </div>

        {{-- js/characters.js swaps the picture for the truck itself, which you can turn, like the Sewniverse's characters. It spins once, the first time it comes into view, to show that it can. --}}
        <div class="characters__stage big-red" data-character="truck" data-name="Big Red" data-front="-0.7" data-spin>
            <img src="{{ url('img/characters/truck.webp') }}" alt="Big Red, a big red truck with five parcels piled on the back." width="560" height="560" draggable="false" />
        </div>
    </div>

    {{-- The press kit's film of the series. Only its first picture loads until it's played. --}}
    <div id="trailer" class="tiny-press tiny-trailer">
        {{-- The same as the button beside it, so the keyboard skips it. --}}
        <button type="button" class="game__thumbnail press__play" popovertarget="film-series" tabindex="-1" aria-hidden="true">
            <img src="{{ url('img/tiny-tarmac/press-kit/film-series.webp') }}" alt="" width="1200" height="675" loading="lazy" />
            <x-icon name="play-square" />
        </button>
        <div class="tiny-prints__introduction">
            <h3 class="title">The Trailer</h3>
            <p class="tagline">Some boxes were harmed.</p>
            <p>
                Big Red’s first three games in thirty seconds: a town, a desert, and a field that belongs to somebody
                else. Turn the sound up for the engines, or down for the crunching. There are more films in
                <a href="#press-kit">the press kit</a>.
            </p>
            <button type="button" class="print__button game__button" popovertarget="film-series" aria-haspopup="dialog">Play the trailer <x-icon name="play" /></button>
        </div>
        @include('partials.film', ['slug' => 'series', 'seconds' => 30, 'label' => 'The Tiny Tarmac trailer'])
    </div>

    <ul class="tiny-sections">
        @foreach ([
            ['originals', 'The Originals', 'One wobbly red truck, too many boxes, and a town full of lampposts. This is where it all began.', $originals, '#6f231d', '#df3b30'],
            ['odd-jobs', 'Odd Jobs', 'The same truck, with stranger loads: sheep, elephants, dinosaurs, and a delivery to the moon.', $oddJobs, '#4f3f22', '#ffbe3d'],
            ['arcade', 'The Arcade', 'Puzzles from the rest of the job. Pack the truck, sort the parcels, and build the bridge.', $arcade, '#2a2350', '#8f7fe8'],
            ['flat-out', 'Flat Out', 'No boxes, and no brakes to speak of. Racing, on the road, in the mud and over other people’s cars.', $flatOut->concat($offCircuit)->concat($twoWheels), '#12382c', '#3fae7a'],
            ['tiny-tide', 'Tiny Tide', 'The deliveries go to sea: a little red boat, a cluster of islands, and no brakes at all.', $tinyTide, '#0f4254', '#3bb3c4'],
            ['tiny-turbulence', 'Tiny Turbulence', 'And then they take off: a little red plane, five parcels too many, and a race round some very large windsocks.', $tinyTurbulence, '#2b3a78', '#8fa3ee'],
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

    {{-- The first sheet of tiny-tarmac/prints.blade.php, without its parts, and a test checks that they say the same. The town in kits.json is all of the dioramas together, and not a kit. --}}
    @php($kits = json_decode((string) file_get_contents('source/models/prints/kits.json'), true)['kits'])
    <div id="prints" class="tiny-prints">
        <div class="print__paper">
            <div class="print__views">
                {!! file_get_contents('resources/images/prints/big-red.html') !!}
            </div>
            <dl class="print__details">
                <div><dt>Drawing</dt><dd>1 of {{ count($kits) - 1 }}</dd></div>
                <div><dt>Kind</dt><dd>Model</dd></div>
                <div><dt>Scale</dt><dd>1:50</dd></div>
                <div><dt>Size</dt><dd>{{ implode(' × ', $kits['big-red']['size']) }} mm</dd></div>
                <div><dt>Printing</dt><dd>About 6½ hours</dd></div>
                <div><dt>Plastic</dt><dd>164 g</dd></div>
            </dl>
        </div>
        <div class="tiny-prints__introduction">
            <h3 class="title">The Prints</h3>
            <p class="tagline">Some assembly required.</p>
            <p>
                Big Red, the lamppost and most of a very small town, in {{ count($kits) - 1 }} kits to download and
                3D print. Each has a drawing that comes apart, so you can see what goes where.
            </p>
            <a href="{{ url('tiny-tarmac/prints') }}" class="print__button game__button">See the 3D prints <x-icon name="arrow-right-02" /></a>
        </div>
    </div>
</section>

{{-- js/truck.js draws what's on each of these: the truck, which drives to the other end of the road and back, the parcels on the belt, the cars on the race track, the boats and the plane. --}}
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
            empty, and dinosaurs to feed without waking the big one. There are pizzas, ice creams and a wedding
            cake to deliver, fires to put out, and a whole house to move. There’s even a round on the moon. It’s
            the same truck, and it’s just as hard to steer.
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
            Put two wheels on the kerbs in Kerb Appeal, with the city shut for the afternoon, or leave the braking
            as late as you dare in Open Wheels. Creep up on everybody in Silent Running, all electric and all at
            night, or take Big Red racing in Heavy Traffic, and try to keep all the wheels on the road. Mud
            Scramble sends six cars into a corner with room for two, and Loose Ends takes every bend sideways.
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

{{-- Off the Circuit and Two Wheels are Flat Out's other games, in its colour and counted with it, so neither has a card at the top. --}}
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
</section>

<section id="two-wheels" class="games" aria-labelledby="two-wheels-title">
    <h2 id="two-wheels-title" class="title">Two Wheels</h2>
    <p class="tagline">Half the tyres. Twice the wobble.</p>
    @include('partials.game-icons', ['items' => $twoWheels, 'label' => 'Two Wheels games'])

    @foreach ($twoWheels as $game)
    <article class="series-game">
        @include('partials.tarmac-game-card')
        <div class="series-game__introduction">
            <h3>{{ $game->name() }}</h3>
            <p class="series-game__summary">{{ $game->subtitle() }}</p>
            {!! $game->shortIntroduction() !!}
        </div>
    </article>
    @endforeach
</section>

<button type="button" class="truck truck--boats" data-model="{{ url('models/boats.glb') }}" aria-label="Send the boats out to sea">
    <canvas></canvas>
</button>

<section id="tiny-tide" class="games" aria-labelledby="tiny-tide-title">
    <h2 id="tiny-tide-title" class="title">Tiny Tide</h2>
    <p class="tagline">Mind the buoy.</p>
    @include('partials.game-icons', ['items' => $tinyTide, 'label' => 'Tiny Tide games'])
    <div class="games__summary">
        <p>
            The deliveries go to sea, where the roads run out and nothing has any brakes. Take the post round a
            cluster of little islands, race round the same islands far too fast, or see how big a ship one
            little tug can move. <strong>Watch out for wakes…</strong>
        </p>
    </div>

    @foreach ($tinyTide as $game)
    <article class="series-game">
        @include('partials.tarmac-game-card')
        <div class="series-game__introduction">
            <h3>{{ $game->name() }}</h3>
            <p class="series-game__summary">{{ $game->subtitle() }}</p>
            {!! $game->shortIntroduction() !!}
        </div>
    </article>
    @endforeach
</section>

<button type="button" class="truck truck--plane" data-model="{{ url('models/plane.glb') }}" aria-label="Send the plane round the airfield">
    <canvas></canvas>
</button>

<section id="tiny-turbulence" class="games" aria-labelledby="tiny-turbulence-title">
    <h2 id="tiny-turbulence-title" class="title">Tiny Turbulence</h2>
    <p class="tagline">Mind the windsock.</p>
    @include('partials.game-icons', ['items' => $tinyTurbulence, 'label' => 'Tiny Turbulence games'])
    <div class="games__summary">
        <p>
            Some parcels are in a hurry. The plane is as overloaded as the truck ever was, and this time there’s
            nowhere to pull over. <strong>Watch out for the drone…</strong>
        </p>
        <p>
            Once the post is done, there’s a race: six planes, six courses, and windsocks the size of a church.
        </p>
    </div>

    @foreach ($tinyTurbulence as $game)
    <article class="series-game">
        @include('partials.tarmac-game-card')
        <div class="series-game__introduction">
            <h3>{{ $game->name() }}</h3>
            <p class="series-game__summary">{{ $game->subtitle() }}</p>
            {!! $game->shortIntroduction() !!}
        </div>
    </article>
    @endforeach
</section>

{{-- js/truck.js draws what's on each of these: the truck, which drives to the other end of the road and back, the parcels on the belt, the cars on the race track, the boats and the plane. --}}
<button type="button" class="truck" data-model="{{ url('models/truck.glb') }}" aria-label="Send the truck to the other end of the road">
    <canvas></canvas>
</button>

<section id="press-kit" class="games" aria-labelledby="press-kit-title">
    <div class="tiny-press">
        <div class="tiny-prints__introduction">
            <h2 id="press-kit-title" class="title">The Press Kit</h2>
            <p class="tagline">For the front page, or your phone.</p>
            <p>
                The logos, the artwork, the films, and Big Red ready to cut out, for anybody writing about the games.
                There are wallpapers too, for anybody who isn’t.
            </p>
            <a href="{{ url('tiny-tarmac/press-kit') }}" class="print__button game__button">See the press kit <x-icon name="arrow-right-02" /></a>
        </div>
        @include('partials.wallpaper', ['slug' => 'big-red', 'alt' => 'Two of the wallpapers: Big Red on a road across a bright yellow background, on a computer and on a phone.'])
    </div>

    @include('partials.series-navigation')
</section>
</div>

@push('scripts')
    <script type="module" src="{{ \App\Support\Asset::vite('resources/js/truck.js') }}"></script>
    <script type="module" src="{{ \App\Support\Asset::vite('resources/js/characters.js') }}"></script>
    <script type="module" src="{{ \App\Support\Asset::vite('resources/js/film.js') }}"></script>
@endpush

</x-layout>
