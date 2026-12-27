@php([$sewniverse, $others] = $games->partition(fn ($game) => $game->sewniverse === true))
@php([$paperCraft, $others] = $others->partition(fn ($game) => $game->paperCraft === true))
@php([$tinyTarmac, $others] = $others->partition(fn ($game) => $game->tinyTarmac === true))
@php([$tinyTarmacArcade, $others] = $others->partition(fn ($game) => $game->tinyTarmacArcade === true))
@php([$dogAndDuffer, $others] = $others->partition(fn ($game) => $game->dogAndDuffer === true))
<x-layout :$page>
    <div class="games-tiles games-tiles--top"></div>

    <section class="games" aria-labelledby="games-title">
        <h1 id="games-title"><strong>Small games.</strong> Playable in the browser.</h1>
        @include('partials.game-icons', ['items' => $others, 'label' => 'Games'])
        <div class="games__summary">
            <p>
                My son enjoys playing games on his iPad, but the ones he finds online are often frustrating,
                and full of adverts and popups. So, I started making some for him instead.
            </p>
            <p>
                Every game starts with one of my own ideas, which I build up with AI into something he’ll want to play.
                There are no adverts and no popups. They work in the browser, install like apps, and even play offline.
                <strong>Give them a go…</strong>
            </p>
        </div>

        <nav class="games__universes" aria-label="Universes">
            <a href="#paper-craft" class="mat-button">
                <img src="{{ url('img/paper-craft/lettering.svg') }}" alt="Paper Craft" width="940" height="128" />
            </a>
            <a href="#tiny-tarmac" class="tarmac-button">
                <img src="{{ url('img/tiny-tarmac/lettering.webp') }}" alt="Tiny Tarmac" width="1100" height="481" />
            </a>
            <a href="#dog-and-duffer" class="pub-button">
                <img src="{{ url('img/dog-and-duffer/lettering.webp') }}" alt="Dog &amp; Duffer" width="652" height="121" />
            </a>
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
                @include('partials.game-card', ['wide' => true])
                @endforeach
            </div>

            <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>

            <section id="paper-craft" class="games__universe" aria-labelledby="paper-craft-title">
                <h2 id="paper-craft-title">Paper Craft: <em>Make sure you don’t get detention.</em></h2>
                @include('partials.game-icons', ['items' => $paperCraft, 'label' => 'Paper Craft games'])
                <div class="games__summary">
                    <p>
                        Scrap paper: fold it, crumple it, flick it, float it.
                        These are quiet little games for when the teacher isn’t looking, all set in the same school.
                        There are no timers and nothing to unlock, so take as long as you like.
                    </p>
                    <p>
                        Glide a plane across the sports hall, fill the assembly hall with lanterns, or sail a boat round a very big puddle.
                        Feeling competitive? Aim for the bin, flick a ball past the custard, or hop a paper frog round the library.
                        Missed? Nobody saw. Grab another sheet.
                        <strong>What will you do in your free period?</strong>
                        Maybe <a href="#paper-craft-newspapers">read the newspapers</a>.
                    </p>
                </div>

                {{-- js/paper-craft.js sends them off the page, and brings them back. --}}
                <div class="paper-toys">
                    <button type="button" class="paper-toys__ball" aria-label="Roll the paper ball away">
                        <img src="{{ url('img/paper-craft/ball.webp') }}" alt="" width="288" height="288" loading="lazy" draggable="false" />
                    </button>
                    <button type="button" class="paper-toys__plane" aria-label="Throw the paper plane">
                        <img src="{{ url('img/paper-craft/plane.webp') }}" alt="" width="560" height="194" loading="lazy" draggable="false" />
                    </button>
                    <button type="button" class="paper-toys__boat" aria-label="Float the paper boat away">
                        <img src="{{ url('img/paper-craft/boat.webp') }}" alt="" width="440" height="283" loading="lazy" draggable="false" />
                    </button>
                    <button type="button" class="paper-toys__lantern" aria-label="Let the paper lantern go">
                        <img src="{{ url('img/paper-craft/lantern.webp') }}" alt="" width="220" height="341" loading="lazy" draggable="false" />
                    </button>
                </div>

                <div class="games__grid">
                    @foreach ($paperCraft as $game)
                    @include('partials.game-card')
                    @endforeach
                </div>

                @include('partials.newspapers')

                <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>
            </section>

            <section id="tiny-tarmac" class="games__universe" aria-labelledby="tiny-tarmac-title">
                <h2 id="tiny-tarmac-title">Tiny Tarmac: <em>Mind the lamppost.</em></h2>
                @include('partials.game-icons', ['items' => $tinyTarmac, 'label' => 'Tiny Tarmac games'])
                <div class="games__summary">
                    <p>
                        A big red truck on small roads. Every box you load makes it lean further, so a swerve that was
                        safe when it was empty will flatten a lamppost when it’s full. Collect the boxes, follow the
                        arrow, and keep the bill down.
                    </p>
                    <p>
                        Start in the streets of a small town, then take the road out into the desert, and on through
                        the woods and fields. After that there’s work at an airport, a movie studio, a circus, a
                        harbour and a farm, and the odd bank job. It’s the same truck every time, and it’s just as hard
                        to steer.
                        <strong>Mind the lamppost…</strong>
                        or <a href="#tiny-tarmac-arcade">check out the arcade</a>.
                    </p>
                </div>

                <div class="games__grid">
                    @foreach ($tinyTarmac as $game)
                    @include('partials.game-card')
                    @endforeach
                </div>

                <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>

                {{-- js/tiny-tarmac.js loads the truck, and drives it to the other end of the road and back. --}}
                <button type="button" class="tarmac-truck" data-model="{{ url('models/truck.glb') }}" aria-label="Send the truck to the other end of the road">
                    <canvas></canvas>
                </button>
            </section>

            <section id="tiny-tarmac-arcade" class="games__universe" aria-labelledby="tiny-tarmac-arcade-title">
                <h2 id="tiny-tarmac-arcade-title">Tiny Tarmac: <em>Arcade</em></h2>
                @include('partials.game-icons', ['items' => $tinyTarmacArcade, 'label' => 'Tiny Tarmac: Arcade games'])
                <div class="games__summary">
                    <p>
                        There’s more to a parcel than the driving. Somebody has to pack the truck, somebody has to sort
                        the boxes in the middle of the night, somebody has to find out who they were for, and somebody
                        has to build the bridge. These smaller games are about the rest of the job.
                    </p>
                    <p>
                        Fill a truck as full as you dare in Stack &amp; Send, before it all comes out over the tailgate.
                        Run the depot from ten at night until sunrise in Night Sort, through fog, a rush and a power
                        cut. Take your time in Return to Sender, with one street, twelve very late parcels, and
                        labels that nobody can read. Or get a truck over the river in Weak Bridge, on a council
                        budget, and watch the beams go red.
                        <strong>Which shift do you want?</strong>
                    </p>
                </div>

                <div class="games__grid">
                    @foreach ($tinyTarmacArcade as $game)
                    @include('partials.game-card')
                    @endforeach
                </div>

                <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>
            </section>

            <section id="dog-and-duffer" class="games__universe" aria-labelledby="dog-and-duffer-title">
                {{-- js/dog-and-duffer.js swings the board from the bracket: two pictures, one on top of the other (scripts/pub-sign.mjs). --}}
                <button type="button" class="pub-sign" aria-label="Swing the pub’s sign: a smug spaniel with the black ball in his mouth, beside a baffled old man in a flat cap, whose cue has a knot in it">
                    <img src="{{ url('img/dog-and-duffer/bracket.webp') }}" alt="" width="1000" height="1290" loading="lazy" draggable="false" />
                    <img src="{{ url('img/dog-and-duffer/board.webp') }}" alt="" width="1000" height="1290" loading="lazy" draggable="false" class="pub-sign__board" />
                </button>
                <h2 id="dog-and-duffer-title">The Dog &amp; Duffer: <em>Nobody’s any good.</em></h2>
                @include('partials.game-icons', ['items' => $dogAndDuffer, 'label' => 'Dog & Duffer games'])
                <div class="games__summary">
                    <p>
                        A proper English pub, with a patterned carpet, a dog who’s better than you, and a game in every corner.
                        Rack up the pool table, smack a puck across the air hockey, shove one down the long table, fight over
                        the football, bowl at nine nervous skittles, or throw a dart at the wallpaper.
                    </p>
                    <p>
                        Everybody has an excuse: the table’s on a slope, the light was in your eyes, somebody moved the board.
                        So have a go, blame the cue, and have another.
                        “One more game.”
                        <strong>You said that an hour ago.</strong>
                    </p>
                </div>

                <div class="games__grid">
                    @foreach ($dogAndDuffer as $game)
                    @include('partials.game-card')
                    @endforeach
                </div>

                <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>
            </section>

            <section id="sewniverse" class="games__universe" aria-labelledby="sewniverse-title">
                <h2 id="sewniverse-title">The Sewniverse: <em>Where Every Thread Leads Somewhere</em></h2>
                @include('partials.game-icons', ['items' => $sewniverse, 'label' => 'Sewniverse games'])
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

                <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>
            </section>
        </div>
    </section>

    <div class="games-tiles games-tiles--bottom"></div>

    @push('scripts')
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/filter.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/dog-and-duffer.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/characters.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/newspapers.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/paper-craft.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/tiny-tarmac.js') }}"></script>
    @endpush
</x-layout>
