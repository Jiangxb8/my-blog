'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const core = require('../source/js/personal-tools-core');

test('normalizes supported tool names with convert as the fallback', () => {
  assert.equal(core.normalizeToolName('date'), 'date');
  assert.equal(core.normalizeToolName('currency'), 'currency');
  assert.equal(core.normalizeToolName('unknown'), 'convert');
  assert.equal(core.normalizeToolName(null), 'convert');
});

test('validates local image conversion inputs at the exact 20 MB boundary', () => {
  assert.deepEqual(core.validateImageFile({ type: 'image/webp', size: 20 * 1024 * 1024 }), { ok: true, error: '' });
  assert.equal(core.validateImageFile({ type: 'application/pdf', size: 10 }).ok, false);
  assert.equal(core.validateImageFile({ type: 'image/png', size: 20 * 1024 * 1024 + 1 }).error, '文件不能超过 20 MB');
});

test('calculates UTC calendar-day ranges without DST drift or invalid rollover', () => {
  assert.equal(core.calendarDayDifference('2026-03-07', '2026-03-09', false, true), 2);
  assert.equal(core.calendarDayDifference('2026-03-09', '2026-03-07', false, true), -2);
  assert.equal(core.calendarDayDifference('2024-02-28', '2024-03-01', true, true), 3);
  assert.throws(() => core.calendarDayDifference('2026-02-30', '2026-03-01', false, true), /invalid_date/);
});

test('shifts ISO dates across year and leap-day boundaries in UTC', () => {
  assert.equal(core.shiftIsoDate('2026-12-31', 1), '2027-01-01');
  assert.equal(core.shiftIsoDate('2024-02-28', 1), '2024-02-29');
  assert.equal(core.shiftIsoDate('2024-03-01', -1), '2024-02-29');
  assert.throws(() => core.shiftIsoDate('2026-01-01', 1.5), /invalid_days/);
});

test('normalizes only a dated positive exchange payload for the requested pair', () => {
  assert.deepEqual(core.normalizeExchangePayload(
    { date: '2026-08-13', base: 'CNY', quote: 'USD', rate: 0.1392 },
    'CNY',
    'USD'
  ), { date: '2026-08-13', base: 'CNY', quote: 'USD', rate: 0.1392 });
  assert.equal(core.normalizeExchangePayload(
    { date: '2026-08-13', base: 'USD', quote: 'CNY', rate: 7.1 },
    'CNY',
    'USD'
  ), null);
  assert.equal(core.normalizeExchangePayload(
    { date: '2026-02-30', base: 'CNY', quote: 'USD', rate: 0.1392 },
    'CNY',
    'USD'
  ), null);
  assert.equal(core.normalizeExchangePayload(
    { date: '2026-08-13', base: 'CNY', quote: 'USD', rate: 0 },
    'CNY',
    'USD'
  ), null);
});
