import { expect, test } from '@playwright/test';

const DEMO_URL = '/allah-antd/~demos/ahmoney-demo-basic';

test('AhMoney 与 AhNumber 统一去尾零并支持 ProTable valueType 与 AhFormDetail 编辑', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(DEMO_URL);

  await expect(page.getByText('5,625.00', { exact: true }).first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('-¥1,234.50', { exact: true })).toBeVisible();
  await expect(page.getByText('13,805.309735', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('45,000', { exact: true }).first()).toBeVisible();

  // ProTable 单元格：无多余 .000000000 / .000000 尾零，且不出现 %%
  await expect(page.getByRole('cell', { name: '120', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('cell', { name: '45.00', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: '13%', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: '9.5%', exact: true })).toBeVisible();

  // AhFormDetail 查看态格式化 + 编辑态提交纯数字串（无逗号）
  await expect(page.getByText('6,975.00', { exact: true })).toBeVisible();
  await expect(page.getByText('125', { exact: true })).toBeVisible();
  await expect(page.getByText('13%', { exact: true }).nth(1)).toBeVisible();

  const row = page.getByRole('row').filter({
    has: page.getByRole('rowheader', { name: '含税金额', exact: true })
  });
  await row.locator('.ah-form-detail-edit-icon').first().click();
  const input = row.getByRole('spinbutton');
  await input.fill('8888.5');
  await page.locator('.ah-form-detail-edit-bar').getByRole('button', { name: /确\s*认/ }).click();

  await expect(page.getByText('8,888.50', { exact: true })).toBeVisible();
  await expect(page.locator('pre[aria-label="保存结果"]')).toContainText('"totalAmount":"8888.5"');

  // AhProTable 无需外层 ProConfigProvider 即自带 ahValueTypeMap
  await expect(page.getByRole('cell', { name: 'PO202612080003', exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('cell', { name: '75', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: '18.50', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: '1,387.50', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: '6%', exact: true })).toBeVisible();
});
