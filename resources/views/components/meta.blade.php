<link rel="canonical" href="{{ $url }}" />

<meta name="description" content="{{ $description }}" />

<meta property="og:type" content="website" />
<meta property="og:title" content="{{ $title }}" />
<meta property="og:description" content="{{ $description }}" />
<meta property="og:url" content="{{ $url }}" />
<meta property="og:site_name" content="{{ $page->siteName }}" />

<meta property="og:image" content="{{ $image }}" />
@if ($largeImage)
<meta property="og:image:type" content="{{ $imageType }}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
@endif
<meta name="twitter:image" content="{{ $image }}" />

<meta name="twitter:card" content="{{ $largeImage ? 'summary_large_image' : 'summary' }}" />
<meta name="twitter:site" content="{{ '@' . $page->handle }}" />
<meta name="twitter:title" content="{{ $title }}" />
<meta name="twitter:description" content="{{ $description }}" />
<meta property="twitter:url" content="{{ $url }}" />
<meta property="fediverse:creator" content="{{ $page->fediverse }}">
