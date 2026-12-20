<?php

declare(strict_types=1);

use App\Listeners\GenerateOgImage;
use TightenCo\Jigsaw\Events\EventBus;

/** @var EventBus $events */
$events->afterBuild(GenerateOgImage::class);
