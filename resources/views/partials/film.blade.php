{{-- A film in a popover, for the buttons with its popovertarget. It isn't downloaded until it's played. The controls are for js/film.js, and without it they're the browser's own. --}}
<dialog id="film-{{ $slug }}" popover="auto" class="game__lightbox game__lightbox--film" aria-modal="true" aria-label="{{ $label }}">
    <div class="film" tabindex="-1">
        <video src="{{ url("press-kit/tiny-tarmac/films/tiny-tarmac-{$slug}-long.mp4") }}" poster="{{ url("img/tiny-tarmac/press-kit/film-{$slug}.webp") }}" width="1920" height="1080" preload="none" controls playsinline></video>
        <div class="film__controls" hidden>
            <button type="button" class="popover__button" data-film="play" aria-label="Play" autofocus><x-icon name="play" /><x-icon name="pause" /></button>
            <input type="range" class="film__seek" min="0" max="{{ $seconds }}" step="any" value="0" aria-label="Position in the film" autocomplete="off" />
            <span class="film__time">0:00 / 0:{{ $seconds }}</span>
            <button type="button" class="popover__button" data-film="mute" aria-label="Mute" aria-pressed="false"><x-icon name="volume-high" /><x-icon name="volume-mute-02" /></button>
            <button type="button" class="popover__button" data-film="fullscreen" aria-label="Full screen"><x-icon name="full-screen" /></button>
            <button type="button" class="popover__button" popovertarget="film-{{ $slug }}" popovertargetaction="hide" aria-label="Close"><x-icon name="cancel-01" /></button>
        </div>
    </div>
</dialog>
