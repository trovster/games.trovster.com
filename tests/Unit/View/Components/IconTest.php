<?php

declare(strict_types=1);

namespace Tests\Unit\View\Components;

use App\View\Components\Icon;
use PHPUnit\Framework\Attributes\Test;
use PHPUnit\Framework\TestCase;
use RuntimeException;

final class IconTest extends TestCase
{
    #[Test]
    public function iconIsInlinedWithTheHugeiconAttributes(): void
    {
        self::assertStringStartsWith(
            '<svg width="26" height="26" class="icon hugeicon" xmlns="http://www.w3.org/2000/svg"',
            new Icon('github')->render()->toHtml()
        );
    }

    #[Test]
    public function prefixedIconFails(): void
    {
        $this->expectException(RuntimeException::class);

        new Icon('o-film')->render();
    }
}
