(function personalToolsFactory(root, factory) {
  const client = factory();
  if (typeof module === 'object' && module.exports) module.exports = client;
  if (root) root.PersonalTools = client;
}(typeof window !== 'undefined' ? window : globalThis, function createPersonalToolsClient() {
  'use strict';

  const OUTPUT_EXTENSIONS = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp'
  };

  function createToolsController(root) {
    const { document } = root;
    const core = root.PersonalToolsCore;
    const workspace = document?.querySelector('[data-tools-workspace]');
    if (!workspace || !core) return { init() {}, destroy() {} };

    const selectors = [...document.querySelectorAll('[data-tool-select]')];
    const panels = [...document.querySelectorAll('[data-tool-panel]')];
    const fileInput = document.querySelector('[data-convert-file]');
    const formatInput = document.querySelector('[data-convert-format]');
    const qualityInput = document.querySelector('[data-convert-quality]');
    const qualityField = document.querySelector('[data-convert-quality-field]');
    const convertButton = document.querySelector('[data-convert-submit]');
    const convertStatus = document.querySelector('[data-convert-status]');
    const download = document.querySelector('[data-convert-download]');
    const canvas = document.querySelector('[data-convert-canvas]');
    const dateMode = document.querySelector('[data-date-mode]');
    const differencePanel = document.querySelector('[data-date-difference-panel]');
    const shiftPanel = document.querySelector('[data-date-shift-panel]');
    const dateButton = document.querySelector('[data-date-submit]');
    const dateResult = document.querySelector('[data-date-result]');
    const dateStatus = document.querySelector('[data-date-status]');
    const currencyForm = document.querySelector('[data-currency-form]');
    const currencyAmount = document.querySelector('[data-currency-amount]');
    const currencyBase = document.querySelector('[data-currency-base]');
    const currencyQuote = document.querySelector('[data-currency-quote]');
    const currencySwap = document.querySelector('[data-currency-swap]');
    const currencySubmit = document.querySelector('[data-currency-submit]');
    const currencyStatus = document.querySelector('[data-currency-status]');
    const currencyResult = document.querySelector('[data-currency-result]');
    let outputUrl = '';
    let currencyTimer;
    let currencyRequest = 0;
    let initialized = false;

    function clearOutput() {
      if (outputUrl) root.URL.revokeObjectURL(outputUrl);
      outputUrl = '';
      if (download) {
        download.hidden = true;
        download.removeAttribute('href');
      }
    }

    function selectTool(value, updateUrl = true) {
      const active = core.normalizeToolName(value);
      selectors.forEach(button => {
        const selected = button.dataset.toolSelect === active;
        button.setAttribute('aria-selected', String(selected));
        button.setAttribute('tabindex', selected ? '0' : '-1');
      });
      panels.forEach(panel => { panel.hidden = panel.dataset.toolPanel !== active; });
      if (active !== 'convert') clearOutput();
      if (updateUrl) {
        const url = new root.URL(root.location.href);
        url.searchParams.set('tool', active);
        root.history.replaceState(null, '', `${url.pathname}${url.search}`);
      }
      return active;
    }

    function onToolKeydown(event) {
      const currentIndex = selectors.indexOf(event.currentTarget);
      if (currentIndex < 0) return;
      let nextIndex;
      if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % selectors.length;
      else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + selectors.length) % selectors.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = selectors.length - 1;
      else return;
      event.preventDefault();
      const next = selectors[nextIndex];
      selectTool(next.dataset.toolSelect);
      next.focus();
    }

    function updateQualityVisibility() {
      if (qualityField) qualityField.hidden = formatInput?.value === 'image/png';
    }

    async function convertImage() {
      clearOutput();
      const file = fileInput?.files?.[0];
      const validation = core.validateImageFile(file);
      if (!validation.ok) {
        convertStatus.textContent = validation.error;
        return false;
      }
      convertButton.disabled = true;
      convertStatus.textContent = '正在本机转换…';
      let bitmap;
      try {
        bitmap = await root.createImageBitmap(file);
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext('2d').drawImage(bitmap, 0, 0);
        const mime = OUTPUT_EXTENSIONS[formatInput.value] ? formatInput.value : 'image/png';
        const quality = mime === 'image/png' ? undefined : Number(qualityInput.value);
        const blob = await new Promise((resolve, reject) => canvas.toBlob(
          value => value ? resolve(value) : reject(new Error('encode_failed')),
          mime,
          quality
        ));
        outputUrl = root.URL.createObjectURL(blob);
        const baseName = String(file.name || 'converted').replace(/\.[^.]+$/, '') || 'converted';
        download.href = outputUrl;
        download.download = `${baseName}.${OUTPUT_EXTENSIONS[mime]}`;
        download.hidden = false;
        convertStatus.textContent = '转换完成，可下载结果';
        return true;
      } catch (_error) {
        convertStatus.textContent = '图片无法解码或转换，请更换文件';
        return false;
      } finally {
        bitmap?.close?.();
        convertButton.disabled = false;
      }
    }

    function updateDateMode() {
      const shifting = dateMode?.value === 'shift';
      if (differencePanel) differencePanel.hidden = shifting;
      if (shiftPanel) shiftPanel.hidden = !shifting;
    }

    function calculateDate() {
      dateResult.textContent = '';
      dateStatus.textContent = '';
      try {
        if (dateMode.value === 'shift') {
          const base = document.querySelector('[data-date-shift-base]').value;
          const amount = Number(document.querySelector('[data-date-shift-days]').value);
          if (!Number.isInteger(amount) || amount < 0) throw new Error('invalid_days');
          const direction = document.querySelector('[data-date-shift-direction]').value === 'subtract' ? -1 : 1;
          dateResult.textContent = `计算结果：${core.shiftIsoDate(base, direction * amount)}`;
        } else {
          const start = document.querySelector('[data-date-start]').value;
          const end = document.querySelector('[data-date-end]').value;
          const includeStart = document.querySelector('[data-date-include-start]').checked;
          const includeEnd = document.querySelector('[data-date-include-end]').checked;
          const days = core.calendarDayDifference(start, end, includeStart, includeEnd);
          dateResult.textContent = `相差 ${days} 天`;
        }
      } catch (_error) {
        dateStatus.textContent = '请输入有效的日期和整数天数';
      }
    }

    function formatCurrencyAmount(value, currency) {
      return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency,
        maximumFractionDigits: 4
      }).format(value);
    }

    function setCurrencyPending(pending) {
      if (currencySubmit) currencySubmit.disabled = pending;
      if (currencySwap) currencySwap.disabled = pending;
    }

    async function convertCurrency() {
      const requestId = ++currencyRequest;
      const amount = Number(currencyAmount?.value);
      const base = currencyBase?.value || '';
      const quote = currencyQuote?.value || '';
      currencyResult.textContent = '';
      if (!Number.isFinite(amount) || amount < 0) {
        currencyStatus.textContent = '请输入有效的非负金额';
        return false;
      }

      setCurrencyPending(true);
      currencyStatus.textContent = '正在获取参考汇率…';
      try {
        let exchange;
        if (base === quote) {
          exchange = { date: '', base, quote, rate: 1 };
        } else {
          const response = await root.fetch(`/api/exchange-rate?base=${base}&quote=${quote}`, {
            headers: { accept: 'application/json' }
          });
          if (!response.ok) throw new Error('exchange_unavailable');
          exchange = core.normalizeExchangePayload(await response.json(), base, quote);
          if (!exchange) throw new Error('invalid_exchange_payload');
        }
        if (requestId !== currencyRequest) return false;
        currencyResult.textContent = `${formatCurrencyAmount(amount, base)} ≈ ${formatCurrencyAmount(amount * exchange.rate, quote)}`;
        currencyStatus.textContent = exchange.date
          ? `数据日期 ${exchange.date} · 仅供参考`
          : '同币种按 1:1 换算 · 仅供参考';
        return true;
      } catch (_error) {
        if (requestId === currencyRequest) {
          currencyResult.textContent = '';
          currencyStatus.textContent = '汇率服务暂时不可用，请稍后再试';
        }
        return false;
      } finally {
        if (requestId === currencyRequest) setCurrencyPending(false);
      }
    }

    function submitCurrency(event) {
      event?.preventDefault?.();
      root.clearTimeout(currencyTimer);
      currencyTimer = undefined;
      return convertCurrency();
    }

    function debounceCurrency() {
      root.clearTimeout(currencyTimer);
      currencyTimer = root.setTimeout(convertCurrency, 350);
    }

    function swapCurrencies() {
      const base = currencyBase.value;
      currencyBase.value = currencyQuote.value;
      currencyQuote.value = base;
      return convertCurrency();
    }

    function init() {
      if (initialized) return;
      initialized = true;
      const initial = new root.URL(root.location.href).searchParams.get('tool');
      selectTool(initial, false);
      selectors.forEach(button => {
        button.addEventListener('click', () => selectTool(button.dataset.toolSelect));
        button.addEventListener('keydown', onToolKeydown);
      });
      formatInput?.addEventListener('change', updateQualityVisibility);
      convertButton?.addEventListener('click', convertImage);
      download?.addEventListener('click', () => root.setTimeout(clearOutput, 0));
      dateMode?.addEventListener('change', updateDateMode);
      dateButton?.addEventListener('click', calculateDate);
      currencyForm?.addEventListener('submit', submitCurrency);
      currencyAmount?.addEventListener('input', debounceCurrency);
      currencyBase?.addEventListener('change', convertCurrency);
      currencyQuote?.addEventListener('change', convertCurrency);
      currencySwap?.addEventListener('click', swapCurrencies);
      root.addEventListener('pagehide', clearOutput);
      updateQualityVisibility();
      updateDateMode();
    }

    function destroy() {
      clearOutput();
      root.clearTimeout(currencyTimer);
      currencyRequest += 1;
      setCurrencyPending(false);
      initialized = false;
    }

    return { init, destroy, selectTool, convertImage, calculateDate, convertCurrency };
  }

  let controller;
  function init() {
    if (!controller && typeof window !== 'undefined') controller = createToolsController(window);
    controller?.init();
    return controller;
  }

  if (typeof window !== 'undefined' && window.document) {
    if (window.document.readyState === 'loading') window.document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }

  return { createToolsController, init };
}));
