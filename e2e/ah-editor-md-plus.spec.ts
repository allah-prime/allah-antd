import { expect, test, type Page } from '@playwright/test';

const DEMO_URL = '/allah-antd/~demos/aheditor-demo-mdplusdemo';

test.describe.configure({ timeout: 90_000 });

async function waitForEditorReady(page: Page) {
  // 仓库既有 IconSelect 会注入 /icon/ah_icon.js，Dumi 开发服务器对其返回 SPA HTML 导致误报 SyntaxError
  await page.route('**/icon/ah_icon.js', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
  );
  await page.goto(DEMO_URL);
  await expect(page.locator('.atiptap-notion-prosemirror, .ProseMirror').first()).toBeVisible({
    timeout: 60_000
  });
}

test.describe('AhEditor md-plus 与 SSE 流式模式', () => {
  test('1. vis-chart 柱/折/面积快切、图/表视图切换、下钻追问、mermaid/infographic 与 14 种图型渲染无报错', async ({
    page
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${err.message}\n${err.stack || ''}`));

    await waitForEditorReady(page);

    // 滚动触发 vis-chart 视口懒挂载
    const firstVisWrapper = page.locator('.atiptap-rich-code-wrapper[data-rich-code-lang="vis-chart"]').first();
    await firstVisWrapper.scrollIntoViewIfNeeded();
    const visCard = page.getByTestId('markdown-gpt-vis-card').first();
    await expect(visCard).toBeVisible();
    await expect(visCard.locator('canvas, svg').first()).toBeVisible({ timeout: 20_000 });

    // 柱 / 折 / 面积快切
    const typeSwitch = visCard.getByTestId('gpt-vis-type-switch');
    await expect(typeSwitch).toBeVisible();
    await typeSwitch.locator('label').nth(1).click();
    await expect(visCard.locator('canvas, svg').first()).toBeVisible({ timeout: 10_000 });
    await typeSwitch.locator('label').nth(2).click();
    await expect(visCard.locator('canvas, svg').first()).toBeVisible({ timeout: 10_000 });

    // 图 / 表视图切换
    await visCard.getByTestId('gpt-vis-toggle-table').click();
    await expect(visCard.locator('.ant-table')).toBeVisible();
    await visCard.getByTestId('gpt-vis-toggle-table').click();
    await expect(visCard.locator('canvas, svg').first()).toBeVisible();

    // 下钻追问
    await visCard.getByTestId('gpt-vis-drilldown-0').click();
    await expect(page.getByTestId('demo-last-ask')).toContainText('2026-07');

    // 验证 mermaid 与 infographic 渲染
    const mermaidWrapper = page.locator('.atiptap-rich-code-wrapper[data-rich-code-lang="mermaid"]').first();
    await mermaidWrapper.scrollIntoViewIfNeeded();
    const mermaidCard = page.getByTestId('markdown-mermaid');
    await expect(mermaidCard).toBeVisible();
    await expect(mermaidCard.locator('svg').first()).toBeVisible({ timeout: 20_000 });

    const infographicWrapper = page.locator('.atiptap-rich-code-wrapper[data-rich-code-lang="infographic"]').first();
    await infographicWrapper.scrollIntoViewIfNeeded();
    await expect(page.getByTestId('markdown-infographic')).toBeVisible({ timeout: 20_000 });

    // 切换到 14 种图型全集（含 1 个 vis YAML，共 15 个块），逐块滚入视口触发懒挂载
    await page.getByText('14 种图型', { exact: true }).click();
    const allChartWrappers = page.locator(
      '.atiptap-rich-code-wrapper[data-rich-code-lang="vis-chart"], .atiptap-rich-code-wrapper[data-rich-code-lang="vis"]'
    );
    await expect(allChartWrappers).toHaveCount(15, { timeout: 15_000 });
    const count = await allChartWrappers.count();
    for (let i = 0; i < count; i += 1) {
      await allChartWrappers.nth(i).scrollIntoViewIfNeeded();
    }
    await expect
      .poll(async () => page.getByTestId('markdown-gpt-vis-card').count(), { timeout: 20_000 })
      .toBe(15);

    expect(pageErrors).toEqual([]);
  });

  test('2. ui-card 5 类渲染、metric-cards 不重复箭头、表格搜索排序与链接安全拦截', async ({
    page
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${err.message}\n${err.stack || ''}`));

    await waitForEditorReady(page);

    // 逐个滚入 ui-card 外层容器触发 IntersectionObserver 懒挂载
    const uiCardWrappers = page.locator('.atiptap-rich-code-wrapper[data-rich-code-lang="ui-card"]');
    await expect(uiCardWrappers).toHaveCount(5);
    for (let i = 0; i < 5; i += 1) {
      await uiCardWrappers.nth(i).scrollIntoViewIfNeeded();
    }

    // 5 类受控卡片全部存在
    await expect(page.getByTestId('md-ui-metric-cards')).toBeVisible();
    await expect(page.getByTestId('md-ui-interactive-table')).toBeVisible();
    await expect(page.getByTestId('md-ui-document-card')).toBeVisible();
    await expect(page.getByTestId('md-ui-action-form')).toBeVisible();
    await expect(page.getByTestId('md-ui-quick-actions')).toBeVisible();

    // metric-cards: +15.9% 自动渲染 1 个趋势图标；"↑ 12.0%" 自带箭头不重复渲染图标
    const item0 = page.getByTestId('md-ui-metric-item-0');
    const item1 = page.getByTestId('md-ui-metric-item-1');
    await expect(item0.locator('.ant-tag .anticon-arrow-up')).toHaveCount(1);
    await expect(item1.locator('.ant-tag .anticon-arrow-up')).toHaveCount(0);

    // 安全拦截：/api/secret 与 javascript:alert(1) 链接按钮不渲染
    await expect(page.getByTestId('md-ui-metric-source')).toHaveCount(0);
    await expect(page.getByTestId('md-ui-metric-link-0')).toHaveCount(1);
    await expect(page.getByTestId('md-ui-metric-link-1')).toHaveCount(0);
    await expect(page.getByTestId('md-ui-metric-link-2')).toHaveCount(0);

    // interactive-table 搜索过滤、排序与非法行链接拦截（排除 Antd 隐藏测量行 tr.ant-table-measure-row）
    const tableCard = page.getByTestId('md-ui-interactive-table');
    await tableCard.scrollIntoViewIfNeeded();
    await expect(tableCard.locator('tbody tr.ant-table-row')).toHaveCount(3);
    await expect(tableCard.getByTestId('md-ui-table-row-link-0')).toHaveCount(1);
    await expect(tableCard.getByTestId('md-ui-table-row-link-1')).toHaveCount(0);
    await expect(tableCard.getByTestId('md-ui-table-row-link-2')).toHaveCount(0);

    await tableCard.getByTestId('md-ui-table-search').fill('主题 B');
    await expect(tableCard.locator('tbody tr.ant-table-row')).toHaveCount(1);
    await tableCard.getByTestId('md-ui-table-search').fill('');
    await expect(tableCard.locator('tbody tr.ant-table-row')).toHaveCount(3);

    // 排序表头点击不报错
    await tableCard.getByRole('columnheader', { name: '调用次数' }).click();
    await expect(tableCard.locator('tbody tr.ant-table-row')).toHaveCount(3);

    // action-form 提交触发 onAsk
    const formCard = page.getByTestId('md-ui-action-form');
    await formCard.scrollIntoViewIfNeeded();
    await formCard.getByTestId('md-ui-form-submit').click();
    await expect(page.getByTestId('demo-last-ask')).toContainText('Top 10');

    // quick-actions 拦截非法链接，仅保留 2 项
    const qaCard = page.getByTestId('md-ui-quick-actions');
    await qaCard.scrollIntoViewIfNeeded();
    await expect(qaCard.locator('button')).toHaveCount(2);

    expect(pageErrors).toEqual([]);
  });

  test('3. widget-html 严格 sandbox="allow-scripts"、自动撑高与 aiWidget.ask 桥接', async ({
    page
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${err.message}\n${err.stack || ''}`));

    await waitForEditorReady(page);

    // 先滚动外层容器以触发 IntersectionObserver 挂载
    const widgetWrapper = page.locator('.atiptap-rich-code-wrapper[data-rich-code-lang="widget-html"]').first();
    await widgetWrapper.scrollIntoViewIfNeeded();
    const widgetCard = page.getByTestId('sandbox-widget-card');
    await expect(widgetCard).toBeVisible();
    const iframe = widgetCard.getByTestId('sandbox-widget-iframe');
    await expect(iframe).toBeVisible();

    const sandboxAttr = await iframe.getAttribute('sandbox');
    expect(sandboxAttr).toBe('allow-scripts');
    expect(sandboxAttr).not.toContain('allow-same-origin');

    const height = await iframe.evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeGreaterThanOrEqual(160);
    expect(height).toBeLessThanOrEqual(820);

    const frame = page.frameLocator('[data-testid="sandbox-widget-iframe"]');
    await frame.locator('#ask').click();
    await expect(page.getByTestId('demo-last-ask')).toContainText('月增幅');

    expect(pageErrors).toEqual([]);
  });

  test('4. GFM Callout 5 种语义可编辑且序列化无损，LaTeX 渲染正常', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${err.message}\n${err.stack || ''}`));

    await waitForEditorReady(page);

    for (const kind of ['note', 'tip', 'important', 'warning', 'caution']) {
      await expect(page.getByTestId(`markdown-callout-${kind}`)).toBeVisible();
    }

    // 确认 LaTeX 渲染出 .katex 节点
    await expect(page.locator('.katex').first()).toBeVisible({ timeout: 10_000 });

    // 编辑态在 Callout 内输入新增文字并校验导出 Markdown 保留 > [!NOTE]
    const noteBody = page.getByTestId('markdown-callout-note').locator('p').first();
    await noteBody.click();
    await page.keyboard.type('【已编辑】');

    await expect(page.getByTestId('demo-markdown-output')).toContainText('> [!NOTE]');
    await expect(page.getByTestId('demo-markdown-output')).toContainText('【已编辑】');
    await expect(page.getByTestId('demo-markdown-output')).toContainText('$E = mc^2$');

    expect(pageErrors).toEqual([]);
  });

  test('5. 畸形 JSON 降级为源码展示而非白屏', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${err.message}\n${err.stack || ''}`));

    await waitForEditorReady(page);
    await page.getByText('畸形容错', { exact: true }).click();

    await expect(page.getByTestId('md-plus-code-fallback')).toHaveCount(2);
    await expect(page.getByTestId('md-plus-code-fallback').first()).toContainText('broken');
    expect(pageErrors).toEqual([]);
  });

  test('6. Markdown 源码弹窗修改后富视图同步更新且导出一致', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${err.message}\n${err.stack || ''}`));

    await waitForEditorReady(page);

    const richWrapper = page.locator('.atiptap-rich-code-wrapper[data-rich-code-lang="vis-chart"]').first();
    await richWrapper.scrollIntoViewIfNeeded();
    await richWrapper.hover();
    await richWrapper.getByTestId('atiptap-rich-code-edit').click();

    const modal = page.locator('.ant-modal');
    await expect(modal).toBeVisible();
    await expect(modal.locator('.monaco-editor .view-line').first()).toBeVisible({
      timeout: 15_000
    });
    // 等待 jsonConfig 内置的 500ms 自动格式化完成
    await page.waitForTimeout(650);

    await modal.locator('.monaco-editor .view-lines').click();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Backspace');
    const updatedSpec = JSON.stringify({
      type: 'column',
      title: '已修改的图表标题',
      data: [
        { category: '10月', value: 100 },
        { category: '11月', value: 200 }
      ]
    });
    await page.keyboard.insertText(updatedSpec);
    await expect(modal.locator('.monaco-editor')).toContainText('已修改的图表标题');
    await modal.locator('.ant-modal-footer button.ant-btn-primary').click();

    await expect(page.getByTestId('markdown-gpt-vis-card').first()).toContainText('已修改的图表标题');
    await expect(page.getByTestId('demo-markdown-output')).toContainText('已修改的图表标题');

    expect(pageErrors).toEqual([]);
  });

  test('7. SSE 流式逐片灌入：占位遮罩、已完成块零卸载、结束后恢复可编辑且撤销栈无污染', async ({
    page
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${err.message}\n${err.stack || ''}`));

    await waitForEditorReady(page);

    // 步 1：首图完成（处于 streaming 锁定只读）
    await page.getByTestId('demo-sse-step-1').click();
    const editorDom = page.locator('.atiptap-notion-prosemirror, .ProseMirror').first();
    await expect(editorDom).toHaveAttribute('contenteditable', 'false');
    await expect(page.getByTestId('markdown-gpt-vis-card').first()).toContainText('SSE 首张完成图表');

    // 给第一张已完成图表 DOM 节点打存活标记
    await page
      .getByTestId('markdown-gpt-vis-card')
      .first()
      .evaluate((el) => {
        (el as HTMLElement).dataset.e2eAlive = 'true';
      });

    // 步 2：灌入未闭合的第二张 vis-chart 围栏
    await page.getByTestId('demo-sse-step-2').click();
    await expect(page.getByTestId('atiptap-streaming-fence-placeholder')).toBeVisible({
      timeout: 5_000
    });
    const aliveDuringStream = await page
      .getByTestId('markdown-gpt-vis-card')
      .first()
      .evaluate((el) => (el as HTMLElement).dataset.e2eAlive);
    expect(aliveDuringStream).toBe('true');

    // 步 3：闭合围栏并结束 streaming
    await page.getByTestId('demo-sse-step-3').click();
    await expect(page.getByTestId('atiptap-streaming-fence-placeholder')).toHaveCount(0);
    await expect(page.getByTestId('markdown-gpt-vis-card')).toHaveCount(2);
    await expect(page.getByTestId('markdown-gpt-vis-card').nth(1)).toContainText(
      'SSE 第二张完成图表'
    );

    // 第一张图表 DOM 节点依然存活（零卸载零重建）
    const aliveAfterStream = await page
      .getByTestId('markdown-gpt-vis-card')
      .first()
      .evaluate((el) => (el as HTMLElement).dataset.e2eAlive);
    expect(aliveAfterStream).toBe('true');

    // 恢复可编辑
    await expect(editorDom).toHaveAttribute('contenteditable', 'true');

    // 按 Ctrl+Z 不应撤销流式灌入的内容
    await editorDom.click();
    await page.keyboard.press('Control+z');
    await expect(page.getByTestId('markdown-gpt-vis-card')).toHaveCount(2);
    await expect(page.getByTestId('markdown-gpt-vis-card').first()).toContainText('SSE 首张完成图表');

    expect(pageErrors).toEqual([]);
  });
});
