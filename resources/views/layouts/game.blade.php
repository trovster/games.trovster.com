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
                <h2 class="game__title">{{ $page->name() }}</h2>
                @if (trim((string) $page->summary) !== '')
                <p class="game__summary">{{ trim($page->summary) }}</p>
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
            <h2 id="game-screenshots">Screenshots</h2>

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

                    <dialog
                        id="{{ $screenshotId }}"
                        popover="auto"
                        class="game__lightbox project__screenshot-popover"
                        aria-modal="true"
                        aria-label="Screenshot {{ $loop->iteration }} of {{ $loop->count }}">
                        <img src="{{ url($screenshot['image']) }}" alt="{{ $screenshot['alt'] }}" loading="lazy" width="1600" height="900" tabindex="-1" autofocus />

                        @if ($loop->count > 1)
                        <nav class="project__screenshot-pagination" aria-label="Screenshots" hidden>
                            <button
                                type="button"
                                class="popover__button"
                                popovertarget="game-screenshot-{{ $loop->first ? $loop->count : $loop->index }}"
                                popovertargetaction="show"
                                data-project-screenshot="previous"
                                aria-label="Previous screenshot">
                                <x-icon name="arrow-left-02" />
                            </button>
                            <button
                                type="button"
                                class="popover__button"
                                popovertarget="game-screenshot-{{ $loop->last ? 1 : $loop->iteration + 1 }}"
                                popovertargetaction="show"
                                data-project-screenshot="next"
                                aria-label="Next screenshot">
                                <x-icon name="arrow-right-02" />
                            </button>
                        </nav>
                        @endif
                    </dialog>
                </figure>
                @endforeach
            </div>
        </section>

        @push('scripts')
            <script type="module" src="{{ \App\Support\Asset::vite('resources/js/screenshots.js') }}"></script>
        @endpush
        @endif

        @php($series = match (true) {
            $page->paperCraft === true => ['paper-craft', 'Paper Craft'],
            $page->dogAndDuffer === true => ['dog-and-duffer', 'The Dog & Duffer'],
            $page->sewniverse === true => ['sewniverse', 'The Sewniverse'],
            str_starts_with($page->getFilename(), 'tiny-tarmac') => ['tiny-tarmac', 'Tiny Tarmac'],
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
