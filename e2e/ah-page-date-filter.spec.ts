import { expect, test } from '@playwright/test';

const demo = '/allah-antd/~demos/src-ui-ah-page-demo-ahpagecontentdemo';

test.use({ timezoneId: 'Asia/Shanghai', viewport: { width: 1920, height: 1080 } });
test.describe.configure({ timeout: 80_000 });

test('轻量筛选在查询时提交日期范围，并支持链接回显和清空', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00+08:00'));
  await page.goto(`${demo}8?routeId=uis%2FAhPage%2Findex`);
  await page.getByText('销售时间', { exact: true }).first().click({ timeout: 55_000 });
  await page.locator('.ant-picker-presets:visible').getByText('昨日', { exact: true }).click();
  const inputs = page.getByLabel('销售时间', { exact: true });
  await expect(inputs.first()).toHaveValue('2026-11-30');
  await expect(page.locator('.ant-picker-presets:visible')).toHaveCount(0);
  expect(new URL(page.url()).searchParams.has('saleTimeObj')).toBe(false);
  await page.getByRole('button', { name: /^查\s*询$/ }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get('saleTimeObj'))
    .toContain('2026-11-30');

  await page.reload();
  await expect(inputs.first()).toHaveValue('2026-11-30');
  const picker = page.locator('.ant-picker-range').filter({ has: inputs.first() });
  await picker.hover();
  await picker.locator('.ant-picker-clear').click();
  await page.getByRole('button', { name: /^查\s*询$/ }).click();
  await expect.poll(() => new URL(page.url()).searchParams.has('saleTimeObj')).toBe(false);
});

test('声明式筛选弹层允许从原生预设选取日期', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00+08:00'));
  await page.goto(`${demo}9?routeId=uis%2FAhPage%2Findex`);
  await page.getByRole('button', { name: /筛选.*个条件/ }).click({ timeout: 55_000 });
  await page.getByRole('button', { name: /添加筛选条件/ }).click();
  const row = page.locator('.ah-cond-row').last();
  await row.getByRole('combobox').click();
  await page.getByText('销售时间', { exact: true }).filter({ visible: true }).last().click();
  await row.locator('.ant-picker-input input').first().click();
  await page.locator('.ant-picker-presets:visible').getByText('昨日', { exact: true }).click();
  await expect(row.locator('.ant-picker-input input').first()).toHaveValue('2026-11-30');
  await expect(row.locator('.ant-picker-input input').last()).toHaveValue('2026-11-30');
});

test('日期和月份字段使用预设、回显原字符串并可清空', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00+08:00'));
  await page.goto(`${demo}9?routeId=uis%2FAhPage%2Findex`);
  await page.getByRole('button', { name: /筛选.*个条件/ }).click({ timeout: 55_000 });
  for (const { label, preset, expected } of [
    { label: '销售日期', preset: '昨日', expected: '2026-11-30' },
    { label: '会计月份', preset: '上月', expected: '2026-11' }
  ]) {
    await page.getByRole('button', { name: /添加筛选条件/ }).click();
    const row = page.locator('.ah-cond-row').last();
    await row.getByRole('combobox').click();
    await page.locator('.ant-select-dropdown:visible').getByText(label, { exact: true }).click();
    const input = row.getByRole('textbox', { name: label });
    await input.click();
    await page.locator('.ant-picker-presets:visible').getByText(preset, { exact: true }).click();
    await expect(input).toHaveValue(expected);
    await row.locator('.ant-picker').hover();
    await row.locator('.ant-picker-clear').click();
    await expect(input).toHaveValue('');
  }
});
