<section id="sewniverse" class="games__universe" aria-labelledby="sewniverse-title">
    <h2 id="sewniverse-title">The Sewniverse <span class="series-list__tagline">Where Every Thread Leads Somewhere</span></h2>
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

    @include('partials.series-games', ['items' => $sewniverse])

    @include('partials.characters')

    @include('partials.series-navigation')
</section>
