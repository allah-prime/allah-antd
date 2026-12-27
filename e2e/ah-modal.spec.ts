import { expect, test } from '@playwright/test';

const DEMO_URL = '/allah-antd/~demos/ahmodal-demo-titleafterdemo';

test('titleAfter 紧邻标题右侧且同行垂直居中，data-testid 覆盖头尾并支持切换', async ({ page }) => {
  await page.goto(DEMO_URL);
  await expect(page.getByTestId('open-title-after-modal')).toBeVisible({ timeout: 60_000 });
  await page.getByTestId('open-title-after-modal').click();

  const modal = page.locator('[data-testid="demo-modal-title-after"]');
  await expect(modal).toBeVisible();

  const titleAfter = modal.locator('.ah-modal-title-after');
  const titleExtra = modal.locator('.ah-modal-title-extra');
  await expect(titleAfter).toBeVisible();
  await expect(titleExtra).toBeVisible();

  // 等待弹窗打开动画结束并在同一帧内读取位置，避免 zoom 过渡期测量偏差
  await expect(modal.locator('.ant-zoom-enter')).toHaveCount(0);
  await expect
    .poll(async () => {
      return modal.evaluate((root) => {
        const titleEl = root.querySelector('.ant-modal-title');
        const afterEl = root.querySelector('.ah-modal-title-after');
        const extraEl = root.querySelector('.ah-modal-title-extra');
        if (!titleEl || !afterEl || !extraEl) return null;
        // 标题文字位于左侧组的第一个子 div
        const titleTextEl = titleEl.querySelector(':scope > div > div > div');
        if (!titleTextEl) return null;
        const t = titleTextEl.getBoundingClientRect();
        const a = afterEl.getBoundingClientRect();
        const e = extraEl.getBoundingClientRect();
        return {
          gapToTitle: a.x - (t.x + t.width),
          centerDiffY: Math.abs(t.y + t.height / 2 - (a.y + a.height / 2)),
          extraGap: e.x - (a.x + a.width),
          fontWeight: getComputedStyle(afterEl).fontWeight,
        };
      });
    })
    .toMatchObject({
      fontWeight: '400',
    });

  const metrics = await modal.evaluate((root) => {
    const titleEl = root.querySelector('.ant-modal-title')!;
    const titleTextEl = titleEl.querySelector(':scope > div > div > div')!;
    const afterEl = root.querySelector('.ah-modal-title-after')!;
    const extraEl = root.querySelector('.ah-modal-title-extra')!;
    const t = titleTextEl.getBoundingClientRect();
    const a = afterEl.getBoundingClientRect();
    const e = extraEl.getBoundingClientRect();
    return {
      gapToTitle: a.x - (t.x + t.width),
      centerDiffY: Math.abs(t.y + t.height / 2 - (a.y + a.height / 2)),
      extraGap: e.x - (a.x + a.width),
      fontWeight: getComputedStyle(afterEl).fontWeight,
    };
  });

  // 紧邻标题右侧（而非被推到最右端）
  expect(metrics.gapToTitle).toBeGreaterThanOrEqual(0);
  expect(metrics.gapToTitle).toBeLessThanOrEqual(32);

  // 与标题同行垂直居中
  expect(metrics.centerDiffY).toBeLessThanOrEqual(4);

  // titleExtra 位于 titleAfter 右侧
  expect(metrics.extraGap).toBeGreaterThan(0);

  // 字重重置为 400
  expect(metrics.fontWeight).toBe('400');

  // data-testid 下可同时定位头部 Segmented 和正文
  await expect(modal.getByTestId('demo-modal-mode-content')).toContainText('当前为列表模式');
  await modal.locator('.ant-segmented-item', { hasText: '树形' }).click();
  await expect(modal.getByTestId('demo-modal-mode-content')).toContainText('当前为树形模式');
});
