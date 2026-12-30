<section id="paper-craft" class="games__universe" aria-labelledby="paper-craft-title">
    <div class="series-introduction">
        <div>
            <h2 id="paper-craft-title" class="title">Paper Craft</h2>
            <p class="tagline">Make sure you don’t get detention.</p>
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
    </div>

    @include('partials.series-games', ['items' => $paperCraft])

    @include('partials.newspapers')

    @include('partials.series-navigation')
</section>
