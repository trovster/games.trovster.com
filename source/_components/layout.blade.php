@props(['page', 'title' => null, 'description' => null, 'image' => null, 'style' => ''])
@php($title ??= $page->title)
@php($description ??= $page->description)
<!doctype html>
<html lang="{{ $page->language }}">
    <head>
        <meta charset="utf-8" />

        <meta name="author" lang="en" content="{{ $page->author }}" />
        <meta name="robots" content="index,follow" />
        <meta name="viewport" content="width=device-width,initial-scale=1.0" />
        <meta name="color-scheme" content="light dark" />

        <title>{{ $title }}</title>

        <x-meta :$page :$title :$description :image="$image ?? $page->baseUrl . '/og-image.webp'" :generated="$image === null" />

        <link rel="me" href="{{ $page->mastodon }}" />

        <x-favicon />

        @viteRefresh()
        <link rel="stylesheet preload" href="{{ vite('source/_assets/css/games.css') }}" as="style" />
    </head>

    <body id="games" style="{{ $style }}">
        <header class="games-header">
            <a href="{{ $page->baseUrl ?: '/' }}" class="games-header__logo">
                <span>TM</span>
                <span>Games <small>AI-Built</small></span>
            </a>
            <a href="{{ $page->mainUrl }}" rel="me external">trovster.com</a>
        </header>

        <main id="content">
            {{ $slot }}
        </main>

        @stack('scripts')
    </body>
</html>
