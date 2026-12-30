@php($sewniverse = $games->filter(fn ($game) => $game->sewniverse === true))
<x-layout :$page title="The Sewniverse | Games by Trevor Morris" description="A universe made by hand from felt, wool, buttons and thread. Meet its curious characters, and explore a new corner in every game. Free to play in the browser." image="img/sewniverse/og-image.jpg" large-image style="--game-background: #243e4a; --game-text: #fff8e9; --game-accent: #ffd493;">
    @include('partials.series-hero', ['slug' => 'sewniverse', 'name' => 'The Sewniverse', 'logo' => 'img/sewniverse/logo.webp', 'heading' => 'h1'])
    <section class="games series-list"><div class="games__lists">
        @include('partials.sewniverse-section')
    </div></section>
    @push('scripts')
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/characters.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/sewniverse.js') }}"></script>
    @endpush
</x-layout>
