<?php declare(strict_types=1);

namespace Loki\PageStats\Test\Integration\Template;

use Loki\PageStats\Test\Integration\Traits\LayoutLoader;
use Magento\Framework\View\Element\Template;
use Magento\TestFramework\Fixture\AppArea;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

#[AppArea('frontend')]
class StatsTemplateTest extends TestCase
{
    use LayoutLoader;

    #[DataProvider('getStatisticData')]
    public function testRendersStatisticLabel(string $label, string $id): void
    {
        $this->assertMatchesRegularExpression(
            '#<dt>' . preg_quote($label, '#') . '</dt>\s*<dd id="'
            . preg_quote($id, '#') . '">Waiting for page load</dd>#',
            $this->render()
        );
    }

    /**
     * @return array<int, array{string, string}>
     */
    public static function getStatisticData(): array
    {
        return [
            ['Document decoded size', 'loki-page-stats-body-size'],
            ['DOM complete', 'loki-page-stats-dom-complete'],
            ['Elements found', 'loki-page-stats-element-count'],
            ['Recorded event occurrences', 'loki-page-stats-events'],
            ['Recorded external scripts', 'loki-page-stats-script-count'],
            ['Recorded script decoded size', 'loki-page-stats-script-size'],
        ];
    }

    public function testRendersExternalStylesheetWithoutInlineStyles(): void
    {
        $html = $this->render();

        $this->assertStringContainsString('<section class="loki-page-stats"', $html);
        $this->assertMatchesRegularExpression('#<link rel="stylesheet" href="[^"]+/Loki_PageStats/css/stats.css">#', $html);
        $this->assertStringNotContainsString('<style', $html);
        $this->assertStringNotContainsString(' style=', $html);
    }

    public function testRendersDeferredExternalScriptWithoutInlineCode(): void
    {
        $html = $this->render();

        $this->assertSame(1, substr_count($html, '<script '));
        $this->assertMatchesRegularExpression(
            '#<script src="[^"]+/Loki_PageStats/js/stats.js" defer></script>#',
            $html
        );
        $this->assertStringNotContainsString('<script>', $html);
        $this->assertStringNotContainsString('onclick=', $html);
    }

    public function testRendersAccessibleManualControlsAndTimingLimitations(): void
    {
        $html = $this->render();

        $this->assertStringContainsString(
            'aria-label="Page statistics"',
            html_entity_decode($html, ENT_QUOTES | ENT_HTML5, 'UTF-8')
        );
        $this->assertStringContainsString('type="button" data-action="refresh" disabled', $html);
        $this->assertStringContainsString('type="button" data-action="dismiss"', $html);
        $this->assertStringContainsString('role="status" aria-atomic="true"', $html);
        $this->assertStringContainsString('not inline scripts', $html);
        $this->assertStringContainsString('cross-origin timing restrictions', $html);
    }

    private function render(): string
    {
        $block = $this->createLayout()->createBlock(Template::class, 'loki.page-stats.test.' . uniqid(), [
            'data' => ['template' => 'Loki_PageStats::stats.phtml'],
        ]);

        return (string)$block->toHtml();
    }
}
