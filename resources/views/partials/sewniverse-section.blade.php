<section id="sewniverse" class="games__universe" aria-labelledby="sewniverse-title">
    <div class="series-introduction">
        <div>
            <h2 id="sewniverse-title" class="title">The Sewniverse</h2>
            <p class="tagline">Where Every Thread Leads Somewhere</p>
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
        </div>

        {{-- js/sewniverse.js sends him off, and brings him back: two pictures, one on top of the other (scripts/series-artwork.mjs). --}}
        <button type="button" class="felt-rocket" aria-label="Launch Thimble, a knitted rocket with a pink felt nose and a face in his window">
            <span>
                <img src="{{ url('img/sewniverse/rocket.webp') }}" alt="" width="513" height="800" loading="lazy" draggable="false" />
                <img src="{{ url('img/sewniverse/rocket-flying.webp') }}" alt="" width="513" height="800" loading="lazy" draggable="false" />
            </span>
        </button>
    </div>

    @include('partials.series-games', ['items' => $sewniverse])

    @include('partials.characters')

    @include('partials.series-navigation')
</section>
