<?php

declare(strict_types=1);

use App\Listeners\GenerateGameRedirects;
use App\Listeners\GenerateOgImage;
use App\Listeners\GeneratePressKit;
use Illuminate\Support\Str;
use Symfony\Component\Finder\Finder;
use TightenCo\Jigsaw\Events\EventBus;
use TightenCo\Jigsaw\View\BladeCompiler;

/**
 * @var EventBus $events
 * @var BladeCompiler $bladeCompiler
 */
$events->afterBuild(GenerateOgImage::class);
$events->afterBuild(GenerateGameRedirects::class);
$events->afterBuild(GeneratePressKit::class);

/* Class-based components, named as Laravel names them: `src/View/Components/Projects/Card.php` is `<x-projects.card>`. */
foreach (Finder::create()->files()->name('*.php')->in(__DIR__ . '/src/View/Components') as $file) {
    $class = Str::of($file->getRelativePathname())->beforeLast('.php');

    $bladeCompiler->component(
        'App\\View\\Components\\' . $class->replace('/', '\\'),
        $class->explode('/')->map(Str::kebab(...))->implode('.'),
    );
}
