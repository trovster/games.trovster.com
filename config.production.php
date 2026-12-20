<?php

declare(strict_types=1);

return [
    'production' => true,
    /* GitHub Pages' URL, from the deploy workflow: a sub-folder of trovster.github.io until the custom domain is set. */
    'baseUrl' => getenv('BASE_URL') ?: 'https://games.trovster.com',
];
