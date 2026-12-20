@props(['page', 'title', 'description', 'image' => null, 'generated' => false])
@php($url = rtrim($page->getUrl(), '/'))
<link rel="author" href="{{ $page->mainUrl }}/humans.txt" type="text/plain" />
<link rel="author" href="{{ $page->mainUrl }}/about" title="About information" />
<link rel="author" href="{{ $page->mainUrl }}/about/cv" title="CV" />
<link rel="author" href="{{ $page->mainUrl }}/profile.json" type="application/json" />
<link rel="human-json" href="{{ $page->mainUrl }}/.well-known/human.json" type="application/json" />

<link rel="canonical" href="{{ $url }}" />

<link rel="search" type="application/opensearchdescription+xml" title="Search" href="{{ $page->mainUrl }}/opensearch.xml" />

<link rel="webmention" href="{{ $page->mainUrl }}/webmention" />

<meta name="description" content="{{ $description }}" />

<meta property="og:type" content="website" />
<meta property="og:title" content="{{ $title }}" />
<meta property="og:description" content="{{ $description }}" />
<meta property="og:url" content="{{ $url }}" />
<meta property="og:site_name" content="{{ $page->siteName }}" />

@if ($image)
<meta property="og:image" content="{{ $image }}" />
@if ($generated)
<meta property="og:image:type" content="image/webp" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
@endif
<meta name="twitter:image" content="{{ $image }}" />
@endif

<meta name="twitter:card" content="{{ $generated ? 'summary_large_image' : 'summary' }}" />
<meta name="twitter:site" content="{{ '@' . $page->handle }}" />
<meta name="twitter:title" content="{{ $title }}" />
<meta name="twitter:description" content="{{ $description }}" />
<meta property="twitter:url" content="{{ $url }}" />
<meta property="fediverse:creator" content="{{ $page->fediverse }}">
