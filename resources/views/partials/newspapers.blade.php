<details class="newspapers">
    <summary>
        <h3 id="paper-craft-newspapers">Read the newspapers</h3>
        <span class="newspapers__toggle"><x-icon name="arrow-down-01" /></span>
    </summary>
    <div class="games__disclosure-content">
        <ul>
            @php($slugs = $paperCraft->map(fn ($game) => \Illuminate\Support\Str::slug($game->title))->values())
            @foreach ($paperCraft as $game)
            @php($slug = $slugs[$loop->index])
            @php($id = "newspaper-{$slug}")
            @php($image = url("img/games/{$slug}/newspaper.webp"))
            <li>
                <figure>
                    <button type="button" class="newspapers__thumbnail project__screenshot-trigger" popovertarget="{{ $id }}" aria-haspopup="dialog" aria-label="Read the {{ $game->title }} newspaper">
                        <img src="{{ $image }}" alt="" width="1050" height="1485" loading="lazy" />
                    </button>
                    <figcaption>{{ $game->title }}</figcaption>
                </figure>
                <dialog popover="auto" id="{{ $id }}" class="newspapers__view project__screenshot-popover" aria-modal="true" aria-label="{{ $game->title }} newspaper">
                    <div class="newspapers__page" tabindex="-1" autofocus>
                        <img src="{{ $image }}" alt="{{ $game->title }} newspaper front page" width="1050" height="1485" loading="lazy" />
                    </div>
                    <button type="button" class="popover__button newspapers__close" popovertarget="{{ $id }}" popovertargetaction="hide" aria-label="Close newspaper">
                        <x-icon name="cancel-01" />
                    </button>
                    @if ($loop->count > 1)
                    <nav class="project__screenshot-pagination" aria-label="Newspapers" hidden>
                        <button type="button" class="popover__button" popovertarget="newspaper-{{ $slugs[$loop->first ? $loop->count - 1 : $loop->index - 1] }}" popovertargetaction="show" data-project-screenshot="previous" aria-label="Previous newspaper">
                            <x-icon name="arrow-left-02" />
                        </button>
                        <button type="button" class="popover__button" popovertarget="newspaper-{{ $slugs[$loop->last ? 0 : $loop->iteration] }}" popovertargetaction="show" data-project-screenshot="next" aria-label="Next newspaper">
                            <x-icon name="arrow-right-02" />
                        </button>
                    </nav>
                    @endif
                </dialog>
            </li>
            @endforeach
        </ul>
    </div>
</details>
