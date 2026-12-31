@php($screenshots = $page->screenshotList())
<x-layout
    :$page
    :title="$page->metaTitle()"
    :description="$page->metaDescription()"
    :image="$page->image"
    :style="$page->style()">

    <article class="game">
        <header class="game__hero">
            <img src="{{ url($page->artwork) }}" srcset="{{ $page->artworkSrcset() }}" sizes="max(100vw, 48rem)" alt="" class="game__artwork" />
            <h1 @class(['game__logo', "game__logo--{$page->logoPosition}" => $page->logoPosition])>
                <img src="{{ url($page->logo) }}" alt="{{ $page->title }}" />
            </h1>
        </header>

        <div class="game__information">
            <div class="game__content">
                <h2 class="title">{{ $page->name() }}</h2>
                @if (trim((string) $page->summary) !== '')
                <p class="tagline">{{ trim($page->summary) }}</p>
                @endif

                @yield('content')

                @if ($page->repository)
                <a href="{{ $page->repository }}" rel="external" class="game__code">
                    <x-icon name="github" />
                    View the code
                </a>
                @endif
            </div>

            <aside class="game__actions">
                @if ($page->url)
                <a href="{{ $page->url }}" rel="external" class="game__button">
                    <x-icon name="play-square" />
                    Play the Game
                </a>

                <figure class="game__qr">
                    <img src="{{ $page->qrCode() }}" alt="QR code for {{ $page->title }}" width="240" height="240" />
                    <figcaption>Scan to play on your phone or tablet.</figcaption>
                </figure>
                @endif
            </aside>
        </div>

        @if ($screenshots !== [])
        {{-- The project__screenshot-* classes and data-project-screenshot are the hooks for screenshots.js. --}}
        <section class="game__screenshots" aria-labelledby="game-screenshots">
            <h2 id="game-screenshots" class="section-title">Screenshots</h2>

            <div class="game__gallery">
                @foreach ($screenshots as $screenshot)
                @php($screenshotId = "game-screenshot-{$loop->iteration}")
                <figure>
                    <button
                        type="button"
                        class="game__thumbnail project__screenshot-trigger"
                        aria-haspopup="dialog"
                        aria-controls="{{ $screenshotId }}"
                        popovertarget="{{ $screenshotId }}">
                        <img src="{{ url($screenshot['image']) }}" alt="{{ $screenshot['alt'] }}" loading="lazy" width="1600" height="900" />
                    </button>

                    @if ($screenshot['caption'] !== '')
                    <figcaption>{{ $screenshot['caption'] }}</figcaption>
                    @endif

                    @include('partials.lightbox', ['gallery' => 'game-screenshot', 'label' => "Screenshot {$loop->iteration} of {$loop->count}", 'step' => 'screenshot', 'image' => $screenshot['image'], 'alt' => $screenshot['alt'], 'width' => 1600, 'height' => 900])
                </figure>
                @endforeach
            </div>
        </section>
        @endif

        @if ($page->vehicles)
        @php($on = ['pool' => 'in a round pool', 'runway' => 'on a grass landing strip', 'deck' => 'on the deck of an aircraft carrier', 'road' => 'on a straight road'][$page->vehiclesStand ?? ''] ?? 'on a turntable')
        {{-- Made by scripts/vehicles.mjs from the game. js/characters.js swaps each picture for the vehicle itself, on the game's stand from js/stands.js. --}}
        <section class="game__vehicles" aria-labelledby="game-vehicles">
            <h2 id="game-vehicles" class="section-title">{{ $page->vehiclesTitle ?? 'Vehicles' }}</h2>

            <ul data-models="{{ url("models/vehicles/{$page->getFilename()}") }}" data-stand="{{ $page->vehiclesStand ?? 'turntable' }}">
                @foreach ($page->vehicles as $vehicle)
                <li>
                    <div class="characters__stage" data-character="{{ $vehicle['id'] }}" data-name="{{ $vehicle['name'] }}" data-front="0.7"@isset($vehicle['colour']) data-colour="{{ $vehicle['colour'] }}"@endisset>
                        <img src="{{ url("img/games/{$page->getFilename()}/vehicle-{$vehicle['id']}.webp") }}" alt="{{ $vehicle['name'] }}, {{ $vehicle['alt'] }}, {{ $on }}." width="560" height="560" loading="lazy" draggable="false" />
                    </div>
                    <h3>{{ $vehicle['name'] }}</h3>
                    @isset($vehicle['line'])
                    <p>{{ $vehicle['line'] }}</p>
                    @endisset
                </li>
                @endforeach
            </ul>
        </section>
        @push('scripts')
            <script type="module" src="{{ \App\Support\Asset::vite('resources/js/characters.js') }}"></script>
        @endpush
        @endif

        @if ($page->tracks)
        <section class="game__tracks" aria-labelledby="game-tracks">
            <h2 id="game-tracks" class="section-title">{{ $page->tracksTitle ?? 'Tracks' }}</h2>

            <ul>
                @foreach ($page->tracks as $track)
                <li>
                    <button
                        type="button"
                        class="game__track project__screenshot-trigger"
                        style="--track-outline: polygon({{ $track['outline'] }})"
                        aria-haspopup="dialog"
                        aria-controls="game-track-{{ $loop->iteration }}"
                        popovertarget="game-track-{{ $loop->iteration }}">
                        <span class="game__track-picture"><img src="{{ url(\Illuminate\Support\Str::replaceLast('.', '-800.', $track['image'])) }}" srcset="{{ $page->srcset($track['image'], [400, 800]) }}" sizes="(min-width: 72rem) 22rem, (min-width: 57rem) calc(33.3vw - 2rem), (min-width: 38.5rem) calc(50vw - 2.25rem), calc(100vw - 3rem)" alt="" loading="lazy" width="800" height="480" /></span>
                        <span class="game__track-name">{{ $track['name'] }}</span>
                    </button>
                    @include('partials.lightbox', ['gallery' => 'game-track', 'label' => $track['name'], 'step' => ['Worlds' => 'world', 'Stages' => 'stage', 'Strips' => 'strip', 'Arenas' => 'arena', 'Courses' => 'course'][$page->tracksTitle ?? ''] ?? 'track', 'title' => $track['name'], 'image' => $track['image'], 'srcset' => $page->srcset($track['image'], [800, 1200], 1600), 'sizes' => '(min-width: 48rem) min(100vw - 12rem, (100vh - 10rem) * 5 / 3, 96rem), min(100vw - 2rem, (100vh - 8rem) * 5 / 3)', 'alt' => "{$track['name']}, seen from above", 'width' => 1600, 'height' => 960])
                </li>
                @endforeach
            </ul>
        </section>
        @endif

        @if ($page->world)
        <section class="game__world" aria-labelledby="game-world">
            <h2 id="game-world" class="section-title">The World</h2>

            {{-- A gallery of one, for the lightbox. --}}
            @foreach ([$page->world] as $world)
            <button
                type="button"
                class="game__track project__screenshot-trigger"
                style="--track-outline: polygon({{ $world['outline'] }})"
                aria-haspopup="dialog"
                aria-controls="game-world-1"
                popovertarget="game-world-1">
                <span class="game__track-picture"><img src="{{ url($world['image']) }}" srcset="{{ $page->srcset($world['image'], [800, 1200], 2400) }}" sizes="min(100vw - 3rem, 69rem)" alt="{{ $world['alt'] }}" loading="lazy" width="2400" height="1440" /></span>
            </button>
            @include('partials.lightbox', ['gallery' => 'game-world', 'label' => 'The World', 'step' => 'world', 'image' => $world['image'], 'srcset' => $page->srcset($world['image'], [800, 1200], 2400), 'sizes' => 'min(100vw - 2rem, (100vh - 2rem) * 5 / 3)', 'alt' => $world['alt'], 'width' => 2400, 'height' => 1440])
            @endforeach
        </section>
        @endif

        @if ($screenshots !== [] || $page->tracks || $page->world)
        @push('scripts')
            <script type="module" src="{{ \App\Support\Asset::vite('resources/js/screenshots.js') }}"></script>
        @endpush
        @endif

        @php($series = match (true) {
            $page->paperCraft === true => ['paper-craft', 'Paper Craft'],
            $page->dogAndDuffer === true => ['dog-and-duffer', 'The Dog & Duffer'],
            $page->sewniverse === true => ['sewniverse', 'The Sewniverse'],
            str_starts_with($page->getFilename(), 'tiny-tarmac') => ['tiny-tarmac', 'Tiny Tarmac'],
            $page->tinyTide === true => ['tiny-tarmac#tiny-tide', 'Tiny Tide'],
            $page->tinyTurbulence === true => ['tiny-tarmac#tiny-turbulence', 'Tiny Turbulence'],
            default => null,
        })
        <nav class="game__navigation" aria-label="Game navigation">
            @if ($series)
                <a href="{{ url($series[0]) }}" class="game__back"><x-icon name="arrow-left-02" /> More from {{ $series[1] }}</a>
            @else
                <a href="{{ url('/') }}" class="game__back"><x-icon name="arrow-left-02" /> Back to all games</a>
            @endif
            <a href="#" class="games__top" aria-label="Back to top"><x-icon name="arrow-up-01" /></a>
        </nav>
    </article>
</x-layout>
