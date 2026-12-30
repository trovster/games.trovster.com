<div class="series-games">
    @foreach ($items as $game)
    <article class="series-game">
        @include('partials.game-card')
        <div class="series-game__introduction">
            <h3>{{ $game->title }}</h3>
            <p class="series-game__summary">{{ $game->summary }}</p>
            {!! $game->shortIntroduction() !!}
        </div>
    </article>
    @endforeach
</div>
