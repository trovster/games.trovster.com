{{-- One picture of a gallery, in a popover, with arrows to the ones beside it. It goes inside the gallery's loop. The project__screenshot-* classes are the hooks for screenshots.js. --}}
<dialog
    id="{{ $gallery }}-{{ $loop->iteration }}"
    popover="auto"
    @class(['game__lightbox project__screenshot-popover', 'game__lightbox--track' => $gallery !== 'game-screenshot'])
    aria-modal="true"
    aria-label="{{ $label }}">
    <img src="{{ url($image) }}" @isset($srcset) srcset="{{ $srcset }}" sizes="{{ $sizes }}" @endisset alt="{{ $alt }}" loading="lazy" width="{{ $width }}" height="{{ $height }}" tabindex="-1" autofocus />

    @isset($title)
    <p class="game__lightbox-title">{{ $title }}</p>
    @endisset

    @if ($loop->count > 1)
    <nav class="project__screenshot-pagination" aria-label="{{ ucfirst($step) }}s" hidden>
        <button
            type="button"
            class="popover__button"
            popovertarget="{{ $gallery }}-{{ $loop->first ? $loop->count : $loop->index }}"
            popovertargetaction="show"
            data-project-screenshot="previous"
            aria-label="Previous {{ $step }}">
            <x-icon name="arrow-left-02" />
        </button>
        <button
            type="button"
            class="popover__button"
            popovertarget="{{ $gallery }}-{{ $loop->last ? 1 : $loop->iteration + 1 }}"
            popovertargetaction="show"
            data-project-screenshot="next"
            aria-label="Next {{ $step }}">
            <x-icon name="arrow-right-02" />
        </button>
    </nav>
    @endif
</dialog>
