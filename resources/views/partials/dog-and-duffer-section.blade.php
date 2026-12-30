<section id="dog-and-duffer" class="games__universe" aria-labelledby="dog-and-duffer-title">
    {{-- js/dog-and-duffer.js swings the board from the bracket: two pictures, one on top of the other (scripts/pub-sign.mjs). --}}
    <button type="button" class="pub-sign" aria-label="Swing the pub’s sign: a smug spaniel with the black ball in his mouth, beside a baffled old man in a flat cap, whose cue has a knot in it">
        <img src="{{ url('img/dog-and-duffer/bracket.webp') }}" alt="" width="1000" height="1290" loading="lazy" draggable="false" />
        <img src="{{ url('img/dog-and-duffer/board.webp') }}" alt="" width="1000" height="1290" loading="lazy" draggable="false" class="pub-sign__board" />
    </button>
    <h2 id="dog-and-duffer-title">The Dog &amp; Duffer <span class="series-list__tagline">Nobody’s any good.</span></h2>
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

    @include('partials.series-games', ['items' => $dogAndDuffer])

    @include('partials.series-navigation')
</section>
