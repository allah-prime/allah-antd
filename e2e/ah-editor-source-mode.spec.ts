import { expect, test, type Page } from '@playwright/test';

const DEMO_URL = '/allah-antd/~demos/aheditor-demo-sourcemodedemo';

test.describe.configure({ timeout: 90_000 });

async function waitForDemoReady(page: Page) {
  // 仓库既有 IconSelect 会注入 /icon/ah_icon.js，Dumi 开发服务器对其返回 SPA HTML 导致误报 SyntaxError
  await page.route('**/icon/ah_icon.js', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
  );
  await page.goto(DEMO_URL);
  const mainCard = page.getByTestId('source-demo-main');
  await expect(mainCard.locator('.monaco-editor .view-line').first()).toBeVisible({
    timeout: 60_000
  });
  return mainCard;
}

test.describe('AhEditor 纯文本 / Markdown 源码与分栏预览模式', () => {
  test('默认源码编辑、预览、分栏、切回富文本均不破坏 md-plus 原始结构', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${err.message}\n${err.stack || ''}`));

    const mainCard = await waitForDemoReady(page);
    const output = page.getByTestId('source-demo-markdown-output');
    const modeSwitch = mainCard.getByTestId('ah-editor-mode-switch');

    // 1. 初始即为源码模式且无报错
    const originalText = await output.textContent();
    expect(originalText).toContain('> [!IMPORTANT]');
    expect(originalText).toContain('```ui-card');
    expect(originalText).toContain('```mermaid');

    // 2. 在 Monaco 中追加文本，确认原样保留围栏与新增内容
    await mainCard.locator('.monaco-editor .view-lines').click();
    await page.keyboard.press('Control+End');
    await page.keyboard.press('Enter');
    await page.keyboard.insertText('新增源码校验行');
    await expect(output).toContainText('新增源码校验行');
    await expect(output).toContainText('> [!IMPORTANT]');
    await expect(output).toContainText('```ui-card');
    await expect(output).toContainText('```mermaid');
    const afterEditText = await output.textContent();

    // 3. 切到「预览」：正常渲染 Callout、metric-cards、mermaid SVG 与表格，且零改写
    await modeSwitch.getByText('预览', { exact: true }).click();
    await expect(mainCard.getByTestId('markdown-callout-important')).toBeVisible({ timeout: 20_000 });
    const uiCardWrapper = mainCard
      .locator('.atiptap-rich-code-wrapper[data-rich-code-lang="ui-card"]')
      .first();
    await uiCardWrapper.scrollIntoViewIfNeeded();
    await expect(mainCard.getByTestId('md-ui-metric-cards')).toBeVisible({ timeout: 20_000 });

    const mermaidWrapper = mainCard
      .locator('.atiptap-rich-code-wrapper[data-rich-code-lang="mermaid"]')
      .first();
    await mermaidWrapper.scrollIntoViewIfNeeded();
    await expect(mainCard.getByTestId('markdown-mermaid').locator('svg').first()).toBeVisible({
      timeout: 20_000
    });
    await expect(mainCard.locator('table').first()).toBeVisible({ timeout: 10_000 });
    expect(await output.textContent()).toBe(afterEditText);

    // 4. 切到「分栏」：左侧 Monaco 与右侧 metric-cards 预览同时可见
    await modeSwitch.getByText('分栏', { exact: true }).click();
    await expect(mainCard.locator('.monaco-editor .view-line').first()).toBeVisible({
      timeout: 20_000
    });
    const splitUiCard = mainCard
      .locator('.atiptap-rich-code-wrapper[data-rich-code-lang="ui-card"]')
      .first();
    await splitUiCard.scrollIntoViewIfNeeded();
    await expect(mainCard.getByTestId('md-ui-metric-cards')).toBeVisible({ timeout: 20_000 });

    // 5. 切到「富文本」再切回「源码」（期间不编辑）：输出与此前源码完全一致
    await modeSwitch.getByText('富文本', { exact: true }).click();
    await expect(mainCard.locator('.atiptap-notion-prosemirror, .ProseMirror').first()).toBeVisible({
      timeout: 20_000
    });
    await modeSwitch.getByText('源码', { exact: true }).click();
    await expect(mainCard.locator('.monaco-editor .view-line').first()).toBeVisible({
      timeout: 20_000
    });
    expect(await output.textContent()).toBe(afterEditText);

    // 6. 独立纯源码实例可见 Monaco 且无模式切换栏
    const standaloneCard = page.getByTestId('source-demo-standalone');
    await standaloneCard.scrollIntoViewIfNeeded();
    await expect(standaloneCard.locator('.monaco-editor .view-line').first()).toBeVisible({
      timeout: 20_000
    });
    await expect(standaloneCard.getByTestId('ah-editor-mode-switch')).toHaveCount(0);

    expect(pageErrors).toEqual([]);
  });
});
