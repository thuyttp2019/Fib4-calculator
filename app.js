(function (root) {
  "use strict";

  var MAX_AGE = 120;
  var PLATELETS_UNIT_WARNING_THRESHOLD = 1500;

  var FIELD_LABELS = {
    age: "Tuổi",
    ast: "AST",
    alt: "ALT",
    platelets: "Số lượng tiểu cầu",
  };

  /**
   * Chuyển chuỗi nhập liệu sang số thực dương/âm hợp lệ.
   * Hỗ trợ cả dấu chấm (.) và dấu phẩy (,) làm dấu thập phân.
   */
  function parseLocalizedNumber(rawValue) {
    if (typeof rawValue === "number") {
      return Number.isFinite(rawValue) ? rawValue : NaN;
    }

    if (typeof rawValue !== "string") {
      return NaN;
    }

    var trimmed = rawValue.trim();
    if (trimmed === "") {
      return NaN;
    }

    // Chỉ chấp nhận một dấu thập phân (chấm hoặc phẩy), không chấp nhận chữ cái hay nhiều dấu ngăn cách.
    var validNumberPattern = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;
    if (!validNumberPattern.test(trimmed)) {
      return NaN;
    }

    var normalized = trimmed.replace(",", ".");
    var parsed = Number(normalized);

    return Number.isFinite(parsed) ? parsed : NaN;
  }

  /**
   * Kiểm tra tính hợp lệ của 4 thông số đầu vào.
   */
  function validateInputs(rawInputs) {
    var errors = {};
    var values = {};
    var warnings = [];

    var keys = ["age", "ast", "alt", "platelets"];

    for (var i = 0; i < keys.length; i += 1) {
      var key = keys[i];
      var label = FIELD_LABELS[key];
      var raw = rawInputs && rawInputs[key] !== undefined && rawInputs[key] !== null
        ? String(rawInputs[key]).trim()
        : "";

      if (raw === "") {
        errors[key] = "Vui lòng nhập " + label + ".";
        continue;
      }

      var num = parseLocalizedNumber(raw);
      if (!Number.isFinite(num)) {
        errors[key] = label + " không hợp lệ. Vui lòng chỉ nhập số.";
        continue;
      }

      if (num <= 0) {
        errors[key] = label + " phải lớn hơn 0.";
        continue;
      }

      if (key === "age" && num > MAX_AGE) {
        errors[key] = "Tuổi vượt quá giới hạn hợp lý (tối đa " + MAX_AGE + " tuổi).";
        continue;
      }

      values[key] = num;
    }

    var isValid = Object.keys(errors).length === 0;

    if (isValid && values.platelets > PLATELETS_UNIT_WARNING_THRESHOLD) {
      warnings.push(
        "Lưu ý đơn vị: Số lượng tiểu cầu đang nhập lớn hơn 1500. Vui lòng kiểm tra lại đơn vị là 10⁹/L (ví dụ: nhập 150 thay vì 150000 tế bào/µL)."
      );
    }

    return {
      isValid: isValid,
      values: values,
      errors: errors,
      warnings: warnings,
    };
  }

  /**
   * Tính chỉ số FIB-4 theo công thức:
   * FIB-4 = (Age * AST) / (Platelets * sqrt(ALT))
   */
  function calculateFib4(age, ast, alt, platelets) {
    if (
      !Number.isFinite(age) ||
      !Number.isFinite(ast) ||
      !Number.isFinite(alt) ||
      !Number.isFinite(platelets) ||
      age <= 0 ||
      ast <= 0 ||
      alt <= 0 ||
      platelets <= 0
    ) {
      return NaN;
    }

    var numerator = age * ast;
    var denominator = platelets * Math.sqrt(alt);
    var result = numerator / denominator;

    return Number.isFinite(result) ? result : NaN;
  }

  /**
   * Định dạng kết quả với đúng 2 chữ số thập phân.
   */
  function formatFib4(value) {
    if (!Number.isFinite(value)) {
      return "";
    }
    var fixed = value.toFixed(2);
    return fixed === "-0.00" ? "0.00" : fixed;
  }

  var api = {
    parseLocalizedNumber: parseLocalizedNumber,
    validateInputs: validateInputs,
    calculateFib4: calculateFib4,
    formatFib4: formatFib4,
  };

  // Cho phép kiểm thử tự động trong Node.js mà không ảnh hưởng khi mở trực tiếp trên trình duyệt.
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.FIB4 = api;
  }

  // Khởi tạo giao diện khi chạy trên trình duyệt.
  if (typeof document === "undefined") {
    return;
  }

  function initApp() {
    var form = document.getElementById("fib4-form");
    var resetBtn = document.getElementById("reset-btn");
    var resultPanel = document.getElementById("result-panel");
    var resultValueEl = document.getElementById("result-value");
    var resultNoteEl = document.getElementById("result-note");
    var unitWarningEl = document.getElementById("unit-warning");

    if (!form || !resetBtn || !resultPanel || !resultValueEl || !resultNoteEl || !unitWarningEl) {
      return;
    }

    var inputs = {
      age: document.getElementById("age"),
      ast: document.getElementById("ast"),
      alt: document.getElementById("alt"),
      platelets: document.getElementById("platelets"),
    };

    var errorEls = {
      age: document.getElementById("age-error"),
      ast: document.getElementById("ast-error"),
      alt: document.getElementById("alt-error"),
      platelets: document.getElementById("platelets-error"),
    };

    var defaultResultNote =
      'Nhập đủ 4 thông số hợp lệ và nhấn <strong>Tính FIB-4</strong> để xem kết quả.';
    var calculatedResultNote =
      "Phiên bản này chỉ hiển thị giá trị số và chưa tự động phân loại mức độ xơ hóa. Bác sĩ vui lòng diễn giải theo bệnh nguyên và bối cảnh lâm sàng.";

    function setFieldError(key, message) {
      var input = inputs[key];
      var errorEl = errorEls[key];
      if (!input || !errorEl) {
        return;
      }

      if (message) {
        input.setAttribute("aria-invalid", "true");
        errorEl.textContent = message;
      } else {
        input.removeAttribute("aria-invalid");
        errorEl.textContent = "";
      }
    }

    function clearAllErrors() {
      var keys = Object.keys(inputs);
      for (var i = 0; i < keys.length; i += 1) {
        setFieldError(keys[i], "");
      }
    }

    function hideWarning() {
      unitWarningEl.hidden = true;
      unitWarningEl.textContent = "";
    }

    function showWarning(message) {
      unitWarningEl.textContent = message;
      unitWarningEl.hidden = false;
    }

    function clearResult() {
      resultPanel.classList.remove("has-result");
      resultValueEl.classList.add("is-empty");
      resultValueEl.textContent = "—";
      resultNoteEl.innerHTML = defaultResultNote;
    }

    function showResult(formattedValue) {
      resultPanel.classList.add("has-result");
      resultValueEl.classList.remove("is-empty");
      resultValueEl.textContent = formattedValue;
      resultNoteEl.textContent = calculatedResultNote;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var rawInputs = {
        age: inputs.age.value,
        ast: inputs.ast.value,
        alt: inputs.alt.value,
        platelets: inputs.platelets.value,
      };

      var validation = validateInputs(rawInputs);
      clearAllErrors();
      hideWarning();

      if (!validation.isValid) {
        clearResult();

        var firstInvalidKey = null;
        var keys = ["age", "ast", "alt", "platelets"];
        for (var i = 0; i < keys.length; i += 1) {
          var key = keys[i];
          if (validation.errors[key]) {
            setFieldError(key, validation.errors[key]);
            if (!firstInvalidKey) {
              firstInvalidKey = key;
            }
          }
        }

        if (firstInvalidKey && inputs[firstInvalidKey]) {
          inputs[firstInvalidKey].focus();
        }
        return;
      }

      var fib4 = calculateFib4(
        validation.values.age,
        validation.values.ast,
        validation.values.alt,
        validation.values.platelets
      );

      if (!Number.isFinite(fib4)) {
        clearResult();
        setFieldError("platelets", "Không thể tính kết quả với bộ giá trị đã nhập.");
        return;
      }

      if (validation.warnings.length > 0) {
        showWarning(validation.warnings.join(" "));
      }

      showResult(formatFib4(fib4));
    });

    // Xóa lỗi của ô đang sửa và xóa kết quả cũ để tránh nhầm lẫn giữa các bệnh nhân.
    var fieldKeys = Object.keys(inputs);
    for (var i = 0; i < fieldKeys.length; i += 1) {
      (function (key) {
        inputs[key].addEventListener("input", function () {
          setFieldError(key, "");
          hideWarning();
          if (resultPanel.classList.contains("has-result")) {
            clearResult();
          }
        });
      })(fieldKeys[i]);
    }

    resetBtn.addEventListener("click", function () {
      form.reset();
      clearAllErrors();
      hideWarning();
      clearResult();
      inputs.age.focus();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})(typeof window !== "undefined" ? window : globalThis);
