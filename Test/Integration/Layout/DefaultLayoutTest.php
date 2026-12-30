<?php declare(strict_types=1);

namespace Loki\PageStats\Test\Integration\Layout;

use Loki\PageStats\Test\Integration\Traits\LayoutLoader;
use Magento\Framework\View\Element\Template;
use Magento\Framework\App\Config\ScopeConfigInterface;
use Magento\Framework\App\Config\ReinitableConfigInterface;
use Magento\Framework\App\Config\Storage\WriterInterface;
use Magento\Store\Model\ScopeInterface;
use Magento\Store\Model\StoreManagerInterface;
use Magento\Store\Test\Fixture\Store;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\AppIsolation;
use Magento\TestFramework\Fixture\Config;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\Helper\Bootstrap;
use PHPUnit\Framework\TestCase;

#[AppArea('frontend')]
class DefaultLayoutTest extends TestCase
{
    use LayoutLoader;

    #[AppIsolation(true)]
    #[Config('loki_page_stats/general/enabled', '1', 'store', 'default')]
    public function testPageStatsBlockIsAddedToDefaultHandle(): void
    {
        $layout = $this->loadLayout(['default']);

        $block = $layout->getBlock('loki.page-stats');
        $this->assertInstanceOf(Template::class, $block);
        $this->assertSame('Loki_PageStats::stats.phtml', $block->getTemplate());
        $this->assertSame('before.body.end', $layout->getParentName('loki.page-stats'));
    }

    #[AppIsolation(true)]
    #[Config('loki_page_stats/general/enabled', '1', 'store', 'default')]
    public function testBeforeBodyEndRendersPageStats(): void
    {
        $layout = $this->loadLayout(['default']);
        $html = $layout->renderElement('before.body.end');

        $this->assertStringContainsString('class="loki-page-stats"', $html);
        $this->assertTrue($layout->isCacheable());
    }

    #[AppIsolation(true)]
    public function testDefaultConfigurationDoesNotRenderPageStats(): void
    {
        $config = Bootstrap::getObjectManager()->get(ScopeConfigInterface::class);
        $this->assertInstanceOf(ScopeConfigInterface::class, $config);
        $this->assertSame('0', $config->getValue(
            'loki_page_stats/general/enabled',
            ScopeInterface::SCOPE_STORE
        ));
        $this->assertPageStatsDisabled();
    }

    #[AppIsolation(true)]
    #[DataFixture(Store::class, ['code' => 'page_stats_other'])]
    #[Config('loki_page_stats/general/enabled', '1', 'store', 'default')]
    public function testEnablingOneStoreDoesNotEnableAnother(): void
    {
        $storeManager = Bootstrap::getObjectManager()->get(StoreManagerInterface::class);
        $this->assertInstanceOf(StoreManagerInterface::class, $storeManager);
        $originalStore = $storeManager->getStore();
        try {
            $storeManager->setCurrentStore('page_stats_other');
            $this->assertPageStatsDisabled();
        } finally {
            $storeManager->setCurrentStore($originalStore);
        }
    }

    #[AppIsolation(true)]
    #[DbIsolation(true)]
    public function testStoreInheritsEnabledDefault(): void
    {
        $this->enableDefaultConfiguration();
        $layout = $this->loadLayout(['default']);
        $this->assertInstanceOf(Template::class, $layout->getBlock('loki.page-stats'));
        $this->assertTrue($layout->isCacheable());
    }

    #[AppIsolation(true)]
    #[DbIsolation(true)]
    public function testStoreCanOverrideEnabledDefault(): void
    {
        $this->enableDefaultConfiguration();
        $storeManager = Bootstrap::getObjectManager()->get(StoreManagerInterface::class);
        $this->assertInstanceOf(StoreManagerInterface::class, $storeManager);
        $writer = Bootstrap::getObjectManager()->get(WriterInterface::class);
        $this->assertInstanceOf(WriterInterface::class, $writer);
        $writer->save(
            'loki_page_stats/general/enabled',
            '0',
            ScopeInterface::SCOPE_STORES,
            (int)$storeManager->getStore()->getId()
        );
        $this->cleanConfiguration();
        $this->assertPageStatsDisabled();
    }

    private function enableDefaultConfiguration(): void
    {
        $writer = Bootstrap::getObjectManager()->get(WriterInterface::class);
        $this->assertInstanceOf(WriterInterface::class, $writer);
        $writer->save('loki_page_stats/general/enabled', '1');
        $this->cleanConfiguration();
    }

    private function cleanConfiguration(): void
    {
        $config = Bootstrap::getObjectManager()->get(ReinitableConfigInterface::class);
        $this->assertInstanceOf(ReinitableConfigInterface::class, $config);
        $config->reinit();
    }

    private function assertPageStatsDisabled(): void
    {
        $layout = $this->loadLayout(['default']);
        $this->assertFalse($layout->getBlock('loki.page-stats'));
        $html = $layout->renderElement('before.body.end');
        $this->assertStringNotContainsString('loki-page-stats', $html);
        $this->assertStringNotContainsString('Loki_PageStats', $html);
        $this->assertTrue($layout->isCacheable());
    }

    public function testLayoutFilesUseValidSchemaLocation(): void
    {
        $layoutFiles = glob(dirname(__DIR__, 3) . '/view/frontend/layout/*.xml');
        $this->assertNotEmpty($layoutFiles);

        foreach ($layoutFiles as $layoutFile) {
            $xml = simplexml_load_file($layoutFile);
            $this->assertInstanceOf(\SimpleXMLElement::class, $xml);
            $schemaLocation = (string)$xml->attributes('http://www.w3.org/2001/XMLSchema-instance')
                ->noNamespaceSchemaLocation;

            $this->assertSame(
                'urn:magento:framework:View/Layout/etc/page_configuration.xsd',
                $schemaLocation,
                basename($layoutFile)
            );
        }
    }
}
