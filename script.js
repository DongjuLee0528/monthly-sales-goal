'use strict';

(function () {
  var STATUS_ICONS = {
    achieved:
      '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd" /></svg>',
    near:
      '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd" /></svg>',
    missed:
      '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd" /></svg>'
  };

  function normalizeNumber(value) {
    return Math.round(value * 1e9) / 1e9;
  }

  function formatAmount(value) {
    return normalizeNumber(value).toLocaleString('ko-KR', {
      maximumFractionDigits: 4
    });
  }

  function parseSalesInput(inputEl) {
    if (!inputEl) {
      return null;
    }

    if (inputEl.validity && inputEl.validity.badInput) {
      return null;
    }

    var raw = String(inputEl.value).trim();
    if (raw === '') {
      return null;
    }

    if (!/^[+-]?\d+(\.\d+)?$/.test(raw)) {
      return null;
    }

    var numericValue = Number(raw);
    if (!Number.isFinite(numericValue) || Number.isNaN(numericValue) || numericValue < 0) {
      return null;
    }

    return normalizeNumber(numericValue);
  }

  function evaluateSales(targetSales, currentSales, additionalSales) {
    var expectedTotal = normalizeNumber(currentSales + additionalSales);
    var statusKey = 'missed';
    var judgement = '목표 미달';
    var shortfall = 0;

    if (expectedTotal >= targetSales) {
      statusKey = 'achieved';
      judgement = '목표 달성';
    } else if (normalizeNumber(expectedTotal * 10) >= normalizeNumber(targetSales * 9)) {
      statusKey = 'near';
      judgement = '목표 근접';
      shortfall = normalizeNumber(targetSales - expectedTotal);
    } else {
      statusKey = 'missed';
      judgement = '목표 미달';
      shortfall = normalizeNumber(targetSales - expectedTotal);
    }

    var rate = 100;
    if (targetSales > 0) {
      rate = (expectedTotal / targetSales) * 100;
    }

    return {
      targetSales: targetSales,
      currentSales: currentSales,
      additionalSales: additionalSales,
      expectedTotal: expectedTotal,
      statusKey: statusKey,
      judgement: judgement,
      shortfall: shortfall,
      rate: rate
    };
  }

  function init() {
    var form = document.getElementById('sales-form');
    var targetInput = document.getElementById('target-sales');
    var currentInput = document.getElementById('current-sales');
    var additionalInput = document.getElementById('additional-sales');
    var resetBtn = document.getElementById('reset-btn');

    var errorBanner = document.getElementById('error-message');
    var errorText = document.getElementById('error-text');

    var resultEmpty = document.getElementById('result-empty');
    var resultContent = document.getElementById('result-content');
    var statusBox = document.getElementById('status-box');
    var statusIconWrap = document.getElementById('status-icon-wrap');
    var judgementText = document.getElementById('judgement-text');
    var shortfallText = document.getElementById('shortfall-text');

    var expectedTotalText = document.getElementById('expected-total-text');
    var targetDisplayText = document.getElementById('target-display-text');
    var formulaText = document.getElementById('formula-text');
    var rateLabel = document.getElementById('rate-label');

    var progressBar = document.getElementById('progress-bar');
    var progressFill = document.getElementById('progress-fill');
    var progressPercent = document.getElementById('progress-percent');

    var inputs = [targetInput, currentInput, additionalInput];

    inputs.forEach(function (input) {
      input.value = '';
    });

    function clearFieldErrors() {
      inputs.forEach(function (input) {
        input.classList.remove('is-invalid');
        input.removeAttribute('aria-invalid');
      });
    }

    function showError(invalidInputs) {
      errorText.textContent = '값을 확인해 주세요';
      errorBanner.hidden = false;

      clearFieldErrors();
      invalidInputs.forEach(function (input) {
        input.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
      });

      resultContent.hidden = true;
      resultEmpty.hidden = false;
      rateLabel.hidden = true;
    }

    function hideError() {
      errorBanner.hidden = true;
      clearFieldErrors();
    }

    function renderResult(result) {
      hideError();

      resultEmpty.hidden = true;
      resultContent.hidden = false;

      statusBox.className = 'status-box status-' + result.statusKey;
      statusIconWrap.innerHTML = STATUS_ICONS[result.statusKey];
      judgementText.textContent = result.judgement;

      if (result.statusKey === 'achieved') {
        shortfallText.hidden = true;
        shortfallText.textContent = '';
      } else {
        shortfallText.textContent = '목표까지 ' + formatAmount(result.shortfall) + '만원 부족';
        shortfallText.hidden = false;
      }

      expectedTotalText.textContent = formatAmount(result.expectedTotal) + '만원';
      targetDisplayText.textContent = formatAmount(result.targetSales) + '만원';
      formulaText.textContent =
        formatAmount(result.currentSales) +
        ' + ' +
        formatAmount(result.additionalSales) +
        ' = ' +
        formatAmount(result.expectedTotal) +
        '만원';

      var roundedRate = Math.round(result.rate * 10) / 10;
      var clampedPercent = Math.min(100, Math.max(0, result.rate));

      progressPercent.textContent = roundedRate.toLocaleString('ko-KR') + '%';
      rateLabel.textContent = '달성률 ' + roundedRate.toLocaleString('ko-KR') + '%';
      rateLabel.hidden = false;

      progressFill.className = 'progress-fill status-' + result.statusKey;
      progressFill.style.width = clampedPercent + '%';
      progressBar.setAttribute('aria-valuenow', String(Math.round(clampedPercent)));
    }

    function handleCalculate() {
      var targetSales = parseSalesInput(targetInput);
      var currentSales = parseSalesInput(currentInput);
      var additionalSales = parseSalesInput(additionalInput);

      var invalidInputs = [];
      if (targetSales === null) invalidInputs.push(targetInput);
      if (currentSales === null) invalidInputs.push(currentInput);
      if (additionalSales === null) invalidInputs.push(additionalInput);

      if (invalidInputs.length > 0) {
        showError(invalidInputs);
        return;
      }

      var result = evaluateSales(targetSales, currentSales, additionalSales);
      renderResult(result);
    }

    function handleReset() {
      form.reset();
      hideError();
      resultContent.hidden = true;
      resultEmpty.hidden = false;
      rateLabel.hidden = true;
      progressFill.style.width = '0%';
      targetInput.focus();
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      handleCalculate();
    });

    resetBtn.addEventListener('click', handleReset);

    inputs.forEach(function (input) {
      input.addEventListener('input', function () {
        if (!errorBanner.hidden) {
          input.classList.remove('is-invalid');
          input.removeAttribute('aria-invalid');
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
