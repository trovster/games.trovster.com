{{-- The bottom of the Tiny Tarmac page links here. Everything but the films is made by scripts/press-kit.mjs, and src/Listeners/GeneratePressKit.php zips it. --}}
@php
    $count = $games->filter(fn ($game) => $game->tinyTarmac === true || str_starts_with($game->getFilename(), 'tiny-tarmac'))->count();
    $file = static fn (string $name): string => url("press-kit/tiny-tarmac/{$name}");
    $preview = static fn (string $name): string => url("img/tiny-tarmac/press-kit/{$name}.webp");
    $srcset = static fn (string $name, int $small, int $large): string => "{$preview("{$name}-{$small}")} {$small}w, {$preview("{$name}-{$large}")} {$large}w";
    // One file, or everything a pattern matches.
    $size = static fn (string $name): string => round(array_sum(array_map(filesize(...), glob("source/press-kit/tiny-tarmac/{$name}", GLOB_BRACE))) / 1e6) . ' MB';

    $logos = [
        'tiny-tarmac-series' => ['The series', 'img/tiny-tarmac/lettering.webp'],
        'tiny-tarmac' => ['Tiny Tarmac', 'img/games/tiny-tarmac/logo.webp'],
        'tiny-tarmac-2' => ['Tiny Tarmac 2', 'img/games/tiny-tarmac-2/logo.webp'],
        'tiny-tarmac-3' => ['Tiny Tarmac 3', 'img/games/tiny-tarmac-3/logo.webp'],
        'tiny-tide' => ['Tiny Tide', 'img/games/tiny-tide/logo.webp'],
        'tiny-turbulence' => ['Tiny Turbulence', 'img/games/tiny-turbulence/logo.webp'],
    ];
    $trucks = [
        'big-red-front' => ['From the front', 'Big Red from the front, with five parcels piled on the back.'],
        'big-red-side' => ['From the side', 'Big Red from the side, with five parcels piled on the back.'],
        'big-red-back' => ['From behind', 'Big Red from behind, with five parcels piled on the back.'],
    ];
    $artwork = [
        'tiny-tarmac-series' => ['The series', 'Big Red looking for a space in a very full car park, seen from above.'],
        'tiny-tarmac' => ['Tiny Tarmac', 'Big Red, loaded with parcels, leaning round a corner in town.'],
        'tiny-tarmac-2' => ['Tiny Tarmac 2', 'Big Red, loaded with parcels, on a road through the desert.'],
        'tiny-tarmac-3' => ['Tiny Tarmac 3', 'Big Red, loaded with parcels, halfway through a field of sunflowers.'],
    ];
    $films = [
        'series' => ['The series', 'Town, desert and sunflowers, in that order.', '30'],
        '1' => ['Tiny Tarmac', 'Five boxes, one lamppost, £250.', '26'],
        '2' => ['Tiny Tarmac 2', 'Five parcels, five stops, and a telegraph pole.', '26'],
        '3' => ['Tiny Tarmac 3', 'A shortcut, and what the farmer thought of it.', '26'],
    ];
    $wallpapers = [
        'big-red' => ['Big Red', 'The truck on a road across a bright yellow background.'],
        'mind-the-lamppost' => ['Mind the Lamppost', 'Mind the lamppost, painted on a dark road, with skid marks, a parcel and a flattened lamppost that’s still lit.'],
        'full' => ['No Spaces', 'A car park seen from above, full of racing cars, trucks and motorbikes, with Big Red still looking for a space.'],
        'the-shortcut' => ['The Shortcut', 'Big Red leaving a trail through a field of sunflowers, seen from above.'],
        'the-long-way' => ['The Long Way', 'Big Red alone on a road through an orange desert at dusk.'],
        'night-shift' => ['Night Shift', 'Big Red’s headlights on a dark street in town, between the shops and the street lights.'],
        // The rest have the game they're from.
        'red-eye' => ['Red Eye', 'Big Red’s headlights shining across a floodlit airport at night, towards a Tiny Air plane.', 'tiny-tarmac-airport'],
        'quiet-on-set' => ['Quiet on Set', 'Big Red delivering two robots to a film set with a flying saucer, a rocket and a sign saying Mars.', 'tiny-tarmac-movie'],
        'the-big-top' => ['The Big Top', 'A red and white striped circus tent from above, with Big Red on the road between it and a giant clown’s face.', 'tiny-tarmac-circus'],
        'red-sky' => ['Red Sky', 'Big Red carrying fish across a red bridge at sunset, over pink water full of boats.', 'tiny-tarmac-harbour'],
        'herd-mentality' => ['Herd Mentality', 'A flock of sheep standing in a farm track, nose to nose with Big Red.', 'tiny-tarmac-farm'],
        'no-skating' => ['No Skating', 'Big Red in the middle of a frozen pond, beside the words No Skating.', 'tiny-tarmac-snow'],
        'mind-the-hole' => ['Mind the Hole', 'Big Red carrying a girder past a building site’s very large hole, on a road that says Mind the Hole.', 'tiny-tarmac-construction'],
        'it-all-has-to-go-somewhere' => ['It All Has to Go Somewhere', 'Big Red at the recycling centre before dawn, in front of the blue, green and yellow bays for paper, glass and tins.', 'tiny-tarmac-garbage'],
        'one-small-step' => ['One Small Step', 'Big Red leaving a lander’s landing pad with supplies, and tyre tracks across the grey, cratered moon.', 'tiny-tarmac-moon'],
        'dont-wake-the-big-one' => ['Don’t Wake the Big One', 'Big Red creeping past a sleeping dinosaur with a load of its eggs.', 'tiny-tarmac-dinosaur-park'],
        'hosepipe-ban' => ['Hosepipe Ban', 'Big Red the fire engine at night, spraying a bonfire in somebody’s front garden from the middle of the road.', 'tiny-tarmac-fire'],
        'cone-zone' => ['Cone Zone', 'Big Red with a giant ice cream on its roof, serving a queue on the promenade above a row of bright beach huts.', 'tiny-tarmac-ice-cream'],
        'detached' => ['Detached', 'Big Red towing a whole blue beach house along the quay, between the warehouses and the sea.', 'tiny-tarmac-moving-house'],
        'hold-the-anchovies' => ['Hold the Anchovies', 'Big Red carrying pizzas past the numbered houses on the quay, with a fishing boat on the water beside it.', 'tiny-tarmac-pizza'],
        'something-borrowed' => ['Something Borrowed', 'Big Red arriving at a church with a green dome at dusk, with the bride on the back and three cars of guests behind.', 'tiny-tarmac-wedding'],
        'mind-the-buoy' => ['Mind the Buoy', 'A little red boat of parcels leaving a wake across a bright blue sea, on its way round an island with a lighthouse.', 'tiny-tide'],
        'air-mail' => ['Air Mail', 'A little red and yellow plane crossing a river between bright yellow fields.', 'tiny-turbulence'],
    ];
@endphp
<x-layout :$page title="Press Kit | Tiny Tarmac" description="Logos, key artwork, films and wallpapers from Tiny Tarmac, and Big Red ready to cut out. Free to download, and all in one place." image="img/tiny-tarmac/press-kit/og-image.jpg" large-image style="--game-background: #26272d; --game-text: #fff6e4; --game-accent: #ffbe3d;">
<div class="prints press">
    <section class="prints__introduction" aria-labelledby="press-title">
        <img src="{{ url('img/tiny-tarmac/press-kit/logo.webp') }}" alt="" width="1100" height="564" class="prints__logo" />
        <h1 id="press-title" class="title">Tiny Tarmac: The Press Kit</h1>
        <p class="tagline">This way up.</p>
        <div class="games__summary">
            <p>
                Here’s everything you need to write about a big red truck that can’t go round corners: the logos, the
                artwork, the films, and Big Red, already cut out. Help yourself to any of it when you’re covering the games.
            </p>
            <p>
                If you’re only here for the <a href="#wallpapers">wallpapers</a>, they’re at the bottom.
                <strong>We won’t tell your editor.</strong>
            </p>
        </div>

        <div class="press__everything">
            <a href="{{ url('press-kit/tiny-tarmac-press-kit.zip') }}" class="print__button game__button" download><x-icon name="download-01" /> Download the kit</a>
            <p>All of the pictures on this page, in one {{ $size('{logos,big-red,artwork,wallpapers}/*') }} box. The films are extra.</p>
        </div>

        <div class="print__paper press__facts">
            <div>
                <h2>In a sentence</h2>
                <p>
                    Tiny Tarmac is a series of free browser games about a big red truck, some very small roads,
                    and the lampposts in between.
                </p>
                <h2>In a few more</h2>
                <p>
                    It began with one truck, called Big Red, and one job: collect five boxes and bring them back without
                    hitting anything. Every box makes the truck lean further, which is where the lampposts come in. There
                    have since been deliveries to the desert, the woods and the moon, puzzles at the depot, and races for
                    cars, trucks, motorbikes, boats and planes. They play in the browser on phones, tablets and computers,
                    and carry on without a connection.
                </p>
            </div>
            <dl class="print__details">
                <div><dt>Games</dt><dd>{{ $count }}</dd></div>
                <div><dt>Made by</dt><dd>{{ $page->author }}</dd></div>
                <div><dt>On the road since</dt><dd>December 2026</dd></div>
                <div><dt>Plays in</dt><dd>Any modern browser</dd></div>
                <div><dt>Price</dt><dd>Free</dd></div>
                <div><dt>Adverts</dt><dd>None</dd></div>
            </dl>
        </div>
    </section>

    <section id="logos" class="press__section" aria-labelledby="logos-title">
        <h2 id="logos-title" class="title">The Logos</h2>
        <p class="tagline">They stick to anything.</p>
        <p>Each has a white edge, so it’s happy on any colour. The SVGs don’t need a font.</p>
        <ul class="press__grid press__grid--three">
            @foreach ($logos as $slug => [$name, $image])
            <li>
                <div class="press__logo"><img src="{{ url($image) }}" alt="The logo of {{ $slug === 'tiny-tarmac-series' ? 'the Tiny Tarmac series' : $name }}" loading="lazy" /></div>
                <h3>{{ $name }}</h3>
                <p class="press__files">
                    <a href="{{ $file("logos/{$slug}.svg") }}" aria-label="{{ $name }} logo, SVG" download>SVG</a>
                    <a href="{{ $file("logos/{$slug}.png") }}" aria-label="{{ $name }} logo, PNG" download>PNG</a>
                </p>
            </li>
            @endforeach
        </ul>
    </section>

    <section id="big-red" class="press__section" aria-labelledby="big-red-title">
        <h2 id="big-red-title" class="title">Big Red</h2>
        <p class="tagline">Every side is the good side. Mostly.</p>
        <p>Cut out, with nothing behind. If you’d rather have one to hold, there’s <a href="{{ url('tiny-tarmac/prints') }}">a kit to 3D print</a>.</p>
        <ul class="press__grid press__grid--trucks">
            @foreach ($trucks as $slug => [$name, $alt])
            <li>
                <div class="press__truck"><img src="{{ $preview("{$slug}-600") }}" srcset="{{ $srcset($slug, 600, 1200) }}" sizes="(min-width: 45rem) 22rem, calc(100vw - 6rem)" alt="{{ $alt }}" loading="lazy" /></div>
                <h3>{{ $name }}</h3>
                <p class="press__files"><a href="{{ $file("big-red/{$slug}.png") }}" aria-label="Big Red {{ lcfirst($name) }}, PNG" download>PNG</a></p>
            </li>
            @endforeach
        </ul>
    </section>

    <section id="artwork" class="press__section" aria-labelledby="artwork-title">
        <h2 id="artwork-title" class="title">The Artwork</h2>
        <p class="tagline">Photographed before the lamppost.</p>
        <p>Each is 3840 × 2160, with the logo or without it, so there’s room for a headline.</p>
        <ul class="press__grid press__grid--two">
            @foreach ($artwork as $slug => [$name, $alt])
            <li>
                <img src="{{ $preview("{$slug}-600") }}" srcset="{{ $srcset($slug, 600, 1200) }}" sizes="(min-width: 45rem) 33rem, calc(100vw - 3rem)" width="1200" height="675" alt="{{ $alt }}" loading="lazy" />
                <h3>{{ $name }}</h3>
                <p class="press__files">
                    <a href="{{ $file("artwork/{$slug}-artwork.jpg") }}" aria-label="{{ $name }} artwork with the logo" download>With the logo</a>
                    <a href="{{ $file("artwork/{$slug}-artwork-without-logo.jpg") }}" aria-label="{{ $name }} artwork without the logo" download>Without</a>
                </p>
            </li>
            @endforeach
        </ul>
    </section>

    <section id="films" class="press__section" aria-labelledby="films-title">
        <h2 id="films-title" class="title">The Films</h2>
        <p class="tagline">All of the stunts are accidents.</p>
        <p>Music, engines and the odd crunch, but nobody says anything. There’s a tall cut of each for phones, 14 seconds long.</p>
        <ul class="press__grid press__grid--two">
            @foreach ($films as $slug => [$name, $about, $seconds])
            @php([$wide, $portrait] = ["films/tiny-tarmac-{$slug}-long.mp4", "films/tiny-tarmac-{$slug}-short-story.mp4"])
            <li>
                <button type="button" class="game__thumbnail press__play" popovertarget="film-{{ $slug }}" aria-haspopup="dialog" aria-label="Play the {{ $name }} film, {{ $seconds }} seconds">
                    <img src="{{ $preview("film-{$slug}") }}" width="1200" height="675" alt="" loading="lazy" />
                    <x-icon name="play-square" />
                </button>
                @include('partials.film', ['label' => "{$name}, a {$seconds}-second film"])
                <h3>{{ $name }}</h3>
                <p>{{ $about }}</p>
                <p class="press__files">
                    <a href="{{ $file($wide) }}" aria-label="{{ $name }} film, landscape, {{ $size($wide) }}" download>Landscape <small>{{ $size($wide) }}</small></a>
                    <a href="{{ $file($portrait) }}" aria-label="{{ $name }} film, portrait, {{ $size($portrait) }}" download>Portrait <small>{{ $size($portrait) }}</small></a>
                </p>
            </li>
            @endforeach
        </ul>
    </section>

    <section id="wallpapers" class="press__section" aria-labelledby="wallpapers-title">
        <h2 id="wallpapers-title" class="title">The Wallpapers</h2>
        <p class="tagline">Looks like work. Isn’t.</p>
        <p>Each is drawn three times, so nothing important ends up under the clock. The tablet’s is square, and works either way up. Each of the Odd Jobs has one, and so do Tiny Tide and Tiny Turbulence.</p>
        <ul class="press__grid press__grid--three">
            @foreach ($wallpapers as $slug => $wallpaper)
            @php([$name, $alt, $from] = [...$wallpaper, null])
            <li>
                @include('partials.wallpaper')
                <h3>{{ $name }}</h3>
                @if ($from)
                <p>From <a href="{{ url($from) }}">{{ $games->first(fn ($game) => $game->getFilename() === $from)->title }}</a></p>
                @endif
                <p class="press__files">
                    @foreach (['desktop', 'tablet', 'phone'] as $kind)
                    <a href="{{ $file("wallpapers/tiny-tarmac-{$slug}-{$kind}.jpg") }}" aria-label="{{ $name }} wallpaper for a {{ $kind }}" download>{{ ucfirst($kind) }}</a>
                    @endforeach
                </p>
            </li>
            @endforeach
        </ul>

        <nav class="game__navigation" aria-label="Page navigation">
            <a href="{{ url('tiny-tarmac') }}" class="game__back"><x-icon name="arrow-left-02" /> More from Tiny Tarmac</a>
            <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>
        </nav>
    </section>
</div>
<script type="module" src="{{ \App\Support\Asset::vite('resources/js/film.js') }}"></script>
</x-layout>
