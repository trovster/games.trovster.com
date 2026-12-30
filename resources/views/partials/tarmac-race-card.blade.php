<div class="game-card race-card" style="--race-colour: {{ $race['colour'] }}@isset($race['horizon']); --race-horizon: url({{ url($race['horizon']) }})@endisset">
    <span class="game-card__artwork"></span>
    @isset($race['logo'])
    <img src="{{ url($race['logo']) }}" alt="{{ $race['title'] }}" class="game-card__logo" loading="lazy" />
    @else
    <div class="race-card__logo">
        <h3>
            <img src="{{ url('img/tiny-tarmac/racing.webp') }}" alt="Tiny Tarmac:" width="1100" height="479" loading="lazy" />
            <span>{{ $race['title'] }}</span>
        </h3>
        <p>{{ $race['tagline'] }}</p>
    </div>
    @endisset
    <p class="race-card__soon">Coming soon</p>
</div>
