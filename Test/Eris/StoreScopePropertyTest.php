<?php declare(strict_types=1);

namespace Loki\PageStats\Test\Eris;

use Eris\Generators;
use Eris\TestTrait;
use Loki\PageStats\Test\Integration\Traits\LayoutLoader;
use Magento\Framework\App\Config\ReinitableConfigInterface;
use Magento\Framework\App\Config\Storage\WriterInterface;
use Magento\Store\Model\ScopeInterface;
use Magento\Store\Model\StoreManagerInterface;
use Magento\TestFramework\Helper\Bootstrap;
use PHPUnit\Framework\TestCase;

class StoreScopePropertyTest extends TestCase
{
    use TestTrait;
    use LayoutLoader;

    /**
     * @magentoAppArea frontend
     * @magentoAppIsolation enabled
     * @magentoDbIsolation enabled
     */
    public function testLayoutFollowsPersistedStoreOverrideOrInheritedDefault(): void
    {
        if (!class_exists(Bootstrap::class)) {
            $this->markTestSkipped('Run Test/Eris with Magento dev/tests/integration/phpunit.xml.');
        }

        $objectManager = Bootstrap::getObjectManager();
        $writer = $objectManager->get(WriterInterface::class);
        $config = $objectManager->get(ReinitableConfigInterface::class);
        $storeManager = $objectManager->get(StoreManagerInterface::class);
        $this->assertInstanceOf(WriterInterface::class, $writer);
        $this->assertInstanceOf(ReinitableConfigInterface::class, $config);
        $this->assertInstanceOf(StoreManagerInterface::class, $storeManager);
        $storeId = (int)$storeManager->getStore()->getId();
        $path = 'loki_page_stats/general/enabled';

        $this->limitTo(24);
        $this->forAll(Generators::choose(0, 1), Generators::elements(null, 0, 1))
            ->then(function (int $default, ?int $override) use (
                $writer,
                $config,
                $storeId,
                $path
            ): void {
                $writer->save($path, (string)$default);
                $writer->delete($path, ScopeInterface::SCOPE_STORES, $storeId);
                if ($override !== null) {
                    $writer->save($path, (string)$override, ScopeInterface::SCOPE_STORES, $storeId);
                }
                $config->reinit();
                $this->assertSame(
                    (bool)($override ?? $default),
                    $config->isSetFlag($path, ScopeInterface::SCOPE_STORE),
                    'Resolved store configuration'
                );

                $layout = $this->loadLayout(['default']);
                $this->assertSame(
                    (bool)($override ?? $default),
                    $layout->getBlock('loki.page-stats') !== false,
                    'Layout block visibility'
                );
                $this->assertTrue($layout->isCacheable());
            });
    }
}
