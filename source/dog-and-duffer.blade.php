@php($dogAndDuffer = $games->filter(fn ($game) => $game->dogAndDuffer === true))
<x-layout :$page title="The Dog & Duffer | Games by Trevor Morris" style="--game-background: #5c2030; --game-text: #fff8e9; --game-accent: #f5ce74;">
    @include('partials.series-hero', ['slug' => 'dog-and-duffer', 'name' => 'The Dog & Duffer', 'logo' => 'img/dog-and-duffer/logo.webp', 'heading' => 'h1'])
    <section class="games series-list"><div class="games__lists">
        @include('partials.dog-and-duffer-section')
    </div></section>
    @push('scripts')
        <script type="module" src="{{ \App\Support\Asset::vite('resources/js/dog-and-duffer.js') }}"></script>
    @endpush
</x-layout>
