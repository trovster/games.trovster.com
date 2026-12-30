@php($paperCraft = $games->filter(fn ($game) => $game->paperCraft === true))
<x-layout :$page title="Paper Craft | Games by Trevor Morris" description="Quiet little games made of scrap paper, all set in the same school. Fold a plane, crumple a ball, float a boat or light a lantern. Free to play in the browser." image="img/paper-craft/og-image.jpg" large-image style="--game-background: #47382d; --game-text: #fff8e9; --game-accent: #ffdb94;">
    @include('partials.series-hero', ['slug' => 'paper-craft', 'name' => 'Paper Craft', 'logo' => 'img/paper-craft/logo.webp', 'heading' => 'h1'])
    <section class="games series-list"><div class="games__lists">
        @include('partials.paper-craft-section')
    </div></section>
    @push('scripts')
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/newspapers.js') }}"></script>
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/paper-craft.js') }}"></script>
    @endpush
</x-layout>
