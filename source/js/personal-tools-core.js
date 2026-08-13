(function personalToolsCoreFactory(root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (root) root.PersonalToolsCore = core;
}(typeof window !== 'undefined' ? window : globalThis, function createPersonalToolsCore() {
  'use strict';

  const TOOL_NAMES = new Set(['convert', 'date', 'currency']);
  const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

  function normalizeToolName(value) {
    const name = String(value || '').trim().toLowerCase();
    return TOOL_NAMES.has(name) ? name : 'convert';
  }

  function validateImageFile(file = {}) {
    if (!IMAGE_TYPES.has(String(file.type || '').toLowerCase())) {
      return { ok: false, error: '仅支持 PNG、JPEG 和 WebP 图片' };
    }
    const size = Number(file.size);
    if (!Number.isFinite(size) || size < 0) return { ok: false, error: '无法读取文件大小' };
    if (size > MAX_IMAGE_BYTES) return { ok: false, error: '文件不能超过 20 MB' };
    return { ok: true, error: '' };
  }

  function parseIsoDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    if (!match) throw new Error('invalid_date');
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const timestamp = Date.UTC(year, month - 1, day);
    const parsed = new Date(timestamp);
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
      throw new Error('invalid_date');
    }
    return timestamp;
  }

  function calendarDayDifference(start, end, includeStart = false, includeEnd = true) {
    const rawDays = (parseIsoDate(end) - parseIsoDate(start)) / 86400000;
    if (rawDays === 0) return includeStart && includeEnd ? 1 : 0;
    const magnitude = Math.max(0, Math.abs(rawDays) + Number(Boolean(includeStart)) + Number(Boolean(includeEnd)) - 1);
    return Math.sign(rawDays) * magnitude;
  }

  function shiftIsoDate(dateKey, days) {
    if (!Number.isInteger(days)) throw new Error('invalid_days');
    return new Date(parseIsoDate(dateKey) + (days * 86400000)).toISOString().slice(0, 10);
  }

  function normalizeExchangePayload(value, base, quote) {
    const rate = Number(value?.rate);
    if (value?.base !== base || value?.quote !== quote || !Number.isFinite(rate) || rate <= 0) return null;
    try {
      parseIsoDate(value.date);
    } catch (_error) {
      return null;
    }
    return { date: value.date, base, quote, rate };
  }

  return { normalizeToolName, validateImageFile, calendarDayDifference, shiftIsoDate, normalizeExchangePayload };
}));
