<article class="game-card race-card" style="--race-colour: {{ $race['colour'] }}">
    <span class="game-card__artwork"></span>
    <div class="race-card__logo">
        <h3>
            <img src="{{ url('img/tiny-tarmac/racing.webp') }}" alt="Tiny Tarmac:" width="1100" height="479" loading="lazy" />
            <span>{{ $race['title'] }}</span>
        </h3>
        <p>{{ $race['tagline'] }}</p>
    </div>
    <p class="race-card__soon">Coming soon</p>
</article>
