import { expect, test } from '@playwright/test';

const demoUrl = '/allah-antd/~demos/datepickerplus-demo-presets';

test.use({ timezoneId: 'Asia/Shanghai' });

test.describe.configure({ timeout: 75_000 });

async function openDemo(page: import('@playwright/test').Page) {
  await page.goto(demoUrl);
  await expect(page.getByPlaceholder('开始日期', { exact: true })).toBeVisible({ timeout: 45_000 });
}

test('内置预设在跨日后重新计算，受控筛选可以清空', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T23:59:00+08:00'));
  await openDemo(page);
  const start = page.getByPlaceholder('开始日期', { exact: true });
  await expect(start).toHaveValue('');

  await start.click();
  await page.getByText('最近 7 天', { exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('2026-12-25 至 2026-12-31');

  await page.clock.setFixedTime(new Date('2027-01-01T00:01:00+08:00'));
  await start.click();
  await page.getByText('最近 7 天', { exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('2026-12-26 至 2027-01-01');

  const picker = page.locator('.ant-picker-range').filter({ has: start });
  await picker.hover();
  await picker.locator('.ant-picker-clear').click();
  await expect(page.getByRole('status')).toHaveText('全部日期');
  await expect(start).toHaveValue('');

  await start.click();
  await page.locator('td[title="2027-01-06"]:visible').first().click();
  await page.locator('td[title="2027-01-09"]:visible').first().click();
  await expect(page.getByRole('status')).toHaveText('2027-01-06 至 2027-01-09');
});

test('时间面板接受回调和固定预设，旧版下拉仍可选自然周期', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T12:34:56+08:00'));
  await openDemo(page);
  const start = page.getByPlaceholder('开始时间', { exact: true });
  const end = page.getByPlaceholder('结束时间', { exact: true });

  await start.click();
  await expect(page.getByText('最近 7 天', { exact: true })).toHaveCount(0);
  await page.getByText('最近 24 小时', { exact: true }).click();
  await expect(start).toHaveValue('2026-11-30 12:34:56');
  await expect(end).toHaveValue('2026-12-01 12:34:56');

  await start.click();
  await page.getByText('2026 年第一季度', { exact: true }).click();
  await expect(start).toHaveValue('2026-01-01 00:00:00');
  await expect(end).toHaveValue('2026-03-31 23:59:59');

  const legacy = page.locator('.salesExtraWrap');
  await expect(legacy.getByRole('textbox').first()).toHaveValue('2026-12-01');
  await legacy.getByRole('combobox').click();
  await page.getByText('本周', { exact: true }).filter({ visible: true }).click();
  await expect(legacy.getByRole('textbox').first()).toHaveValue('2026-11-30');
  await expect(legacy.getByRole('textbox').last()).toHaveValue('2026-12-06');
});
