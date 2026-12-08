import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDecimal, formatMoney, formatNumber, isNegativeDecimal } from '../src/ui/AhMoney/format.ts';

test('formatMoney trims trailing zeros to minDecimals=2 and keeps extra precision', () => {
  assert.equal(formatMoney('5625.000000'), '5,625.00');
  assert.equal(formatMoney('45.500000'), '45.50');
  assert.equal(formatMoney('13805.309735'), '13,805.309735');
  assert.equal(formatMoney('0.000000'), '0.00');
  assert.equal(formatMoney('-0.000000'), '0.00');
  assert.equal(formatMoney('-1234.500000', { symbol: '¥' }), '-¥1,234.50');
  assert.equal(formatMoney('6975.000000', { currency: 'CNY' }), '6,975.00 CNY');
  assert.equal(formatMoney(null), '—');
  assert.equal(formatMoney(''), '—');
  assert.equal(formatMoney(undefined), '—');
});

test('formatNumber trims all redundant trailing zeros with minDecimals=0', () => {
  assert.equal(formatNumber('120.000000000'), '120');
  assert.equal(formatNumber('45000.000000000'), '45,000');
  assert.equal(formatNumber('125.500000'), '125.5');
  assert.equal(formatNumber('0.000000000'), '0');
  assert.equal(formatNumber('-0.000'), '0');
  assert.equal(formatNumber('0.000125000'), '0.000125');
  assert.equal(formatNumber(1e-7), '0.0000001');
  assert.equal(formatNumber('13.0000', { suffix: '%' }), '13%');
  assert.equal(formatNumber('N/A'), 'N/A');
});

test('formatDecimal supports maxDecimals rounding without float error and preserves huge integers', () => {
  assert.equal(formatDecimal('99999999999999999.995000', { minDecimals: 2, maxDecimals: 2 }), '100,000,000,000,000,000.00');
  assert.equal(formatDecimal('-12.345', { minDecimals: 2, maxDecimals: 2 }), '-12.35');
  assert.equal(formatDecimal('1,234.5000', { minDecimals: 2 }), '1,234.50');
  assert.equal(isNegativeDecimal('-0.0001', 2), false);
  assert.equal(isNegativeDecimal('-0.005', 2), true);
});
