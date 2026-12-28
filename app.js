(function (root) {
  "use strict";

  var MAX_AGE = 120;
  var PLATELETS_UNIT_WARNING_THRESHOLD = 1500;
  var CUTOFF_LOW_ADULT = 1.3;
  var CUTOFF_LOW_ELDERLY = 2.0;
  var CUTOFF_HIGH = 2.67;
  var SCALE_MAX = 4.0;
  var ETIOLOGY_LABEL = "Người trưởng thành mắc hoặc nghi ngờ MASLD (Hướng dẫn EASL–EASD–EASO 2024)";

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
   * Định dạng kết quả với đúng 2 chữ số thập phân (cơ bản).
   */
  function formatFib4(value) {
    if (!Number.isFinite(value)) {
      return "";
    }
    var fixed = value.toFixed(2);
    return fixed === "-0.00" ? "0.00" : fixed;
  }

  /**
   * Xác định mức nguy cơ từ giá trị số và cặp ngưỡng.
   */
  function getRiskTier(value, lowCutoff, highCutoff) {
    if (value < lowCutoff) {
      return "low";
    }
    if (value <= highCutoff) {
      return "intermediate";
    }
    return "high";
  }

  /**
   * Phiên giải kết quả FIB-4 dựa trên giá trị chưa làm tròn và độ tuổi
   * theo hướng dẫn EASL–EASD–EASO 2024 về MASLD.
   */
  function interpretFib4(rawValue, age) {
    if (!Number.isFinite(rawValue) || !Number.isFinite(age) || age <= 0) {
      return null;
    }

    if (age < 18) {
      return {
        status: "not_applicable_pediatric",
        isStratified: false,
        riskLevel: null,
        badgeLabel: "Không áp dụng cho trẻ em (< 18 tuổi)",
        warning:
          "Không áp dụng thuật toán phiên giải này cho trẻ em (dưới 18 tuổi). Cân nhắc tham vấn chuyên khoa và lựa chọn phương pháp đánh giá xơ hóa gan phù hợp theo lứa tuổi.",
        lowCutoff: null,
        highCutoff: null,
        thresholdText: "",
        etiologyText: ETIOLOGY_LABEL,
        interpretation: "",
        recommendation: "",
        clinicalCaveat: "",
      };
    }

    if (age < 35) {
      return {
        status: "limited_under_35",
        isStratified: false,
        riskLevel: null,
        badgeLabel: "Không phân tầng tự động (18 đến < 35 tuổi)",
        warning:
          "FIB-4 có độ chính xác hạn chế ở người dưới 35 tuổi. Cân nhắc phương pháp đánh giá xơ hóa gan khác nếu có yếu tố nguy cơ.",
        lowCutoff: null,
        highCutoff: null,
        thresholdText: "",
        etiologyText: ETIOLOGY_LABEL,
        interpretation: "",
        recommendation: "",
        clinicalCaveat: "",
      };
    }

    var isOver65 = age > 65;
    var lowCutoff = isOver65 ? CUTOFF_LOW_ELDERLY : CUTOFF_LOW_ADULT;
    var highCutoff = CUTOFF_HIGH;
    var riskLevel = getRiskTier(rawValue, lowCutoff, highCutoff);

    var thresholdText = isOver65
      ? "Trên 65 tuổi (Nguy cơ thấp < 2.00 · Trung gian 2.00–2.67 · Cao > 2.67)"
      : "Từ 35 đến 65 tuổi (Nguy cơ thấp < 1.30 · Trung gian 1.30–2.67 · Cao > 2.67)";

    var lowCutoffFormatted = lowCutoff.toFixed(2);

    var copyByTier = {
      low: {
        badgeLabel: "Nguy cơ thấp",
        interpretation:
          "Nguy cơ xơ hóa gan tiến triển thấp, nhưng không loại trừ hoàn toàn xơ hóa gan.",
        recommendation:
          "Kiểm soát các yếu tố nguy cơ chuyển hóa – tim mạch, duy trì lối sống lành mạnh và cân nhắc đánh giá lại FIB-4 định kỳ sau 1–3 năm, tùy tình trạng lâm sàng.",
        recommendationItems: [
          "Kiểm soát các yếu tố nguy cơ chuyển hóa – tim mạch, duy trì lối sống lành mạnh và cân nhắc đánh giá lại FIB-4 định kỳ sau 1–3 năm, tùy tình trạng lâm sàng.",
        ],
        clinicalCaveat: "",
      },
      intermediate: {
        badgeLabel: "Nguy cơ trung gian",
        interpretation: "Chưa thể loại trừ xơ hóa gan tiến triển.",
        recommendation:
          "Cân nhắc đo độ đàn hồi gan (VCTE/FibroScan) hoặc xét nghiệm ELF để đánh giá thêm; ưu tiên đo độ đàn hồi gan nếu FIB-4 gần 2.67 hoặc người bệnh có nguy cơ cao. Ở người bệnh MASLD phù hợp, có thể can thiệp lối sống, kiểm soát các yếu tố nguy cơ chuyển hóa và đánh giá lại trong vòng 1 năm; nếu FIB-4 vẫn lớn hơn hoặc bằng ngưỡng phân tầng theo tuổi (≥ " +
          lowCutoffFormatted +
          "), cần thực hiện đo độ đàn hồi gan hoặc xét nghiệm thay thế phù hợp.",
        recommendationItems: [
          "Cân nhắc đo độ đàn hồi gan (VCTE/FibroScan) hoặc xét nghiệm ELF để đánh giá thêm. Ưu tiên đo độ đàn hồi gan nếu FIB-4 gần 2.67 hoặc người bệnh có nguy cơ cao.",
          "Ở người bệnh MASLD phù hợp, có thể can thiệp lối sống, kiểm soát các yếu tố nguy cơ chuyển hóa và đánh giá lại trong vòng 1 năm. Nếu FIB-4 vẫn lớn hơn hoặc bằng ngưỡng phân tầng theo tuổi (≥ " +
            lowCutoffFormatted +
            "), cần thực hiện đo độ đàn hồi gan hoặc xét nghiệm thay thế phù hợp.",
        ],
        clinicalCaveat: "",
      },
      high: {
        badgeLabel: "Nguy cơ cao",
        interpretation: "Nguy cơ xơ hóa gan tiến triển cao.",
        recommendation:
          "Chuyển khám chuyên khoa gan mật và đánh giá chuyên sâu bằng đo độ đàn hồi gan (VCTE/FibroScan) hoặc các xét nghiệm không xâm lấn phù hợp khác (như ELF, MRE) để xác định mức độ xơ hóa và lập kế hoạch theo dõi chuyên khoa.",
        recommendationItems: [
          "Chuyển khám chuyên khoa gan mật và đánh giá chuyên sâu bằng đo độ đàn hồi gan (VCTE/FibroScan) hoặc các xét nghiệm không xâm lấn phù hợp khác (như ELF, MRE) để xác định mức độ xơ hóa và lập kế hoạch theo dõi chuyên khoa.",
        ],
        clinicalCaveat:
          "Không kết luận người bệnh chắc chắn có xơ gan chỉ dựa trên FIB-4.",
      },
    };

    var selected = copyByTier[riskLevel];

    return {
      status: "stratified",
      isStratified: true,
      riskLevel: riskLevel,
      badgeLabel: selected.badgeLabel,
      warning: "",
      lowCutoff: lowCutoff,
      highCutoff: highCutoff,
      thresholdText: thresholdText,
      etiologyText: ETIOLOGY_LABEL,
      interpretation: selected.interpretation,
      recommendation: selected.recommendation,
      recommendationItems: selected.recommendationItems,
      clinicalCaveat: selected.clinicalCaveat,
    };
  }

  /**
   * Định dạng hiển thị FIB-4: mặc định 2 chữ số thập phân, tự động tăng số chữ số thập phân
   * nếu làm tròn 2 chữ số có thể gây hiểu nhầm tại điểm cắt (1.30, 2.00, 2.67).
   */
  function formatFib4ForDisplay(rawValue, age) {
    if (!Number.isFinite(rawValue)) {
      return { text: "", decimals: 2, extendedPrecision: false };
    }

    var result = interpretFib4(rawValue, age);
    if (!result || !result.isStratified) {
      return {
        text: formatFib4(rawValue),
        decimals: 2,
        extendedPrecision: false,
      };
    }

    for (var decimals = 2; decimals <= 6; decimals += 1) {
      var candidateText = rawValue.toFixed(decimals);
      var candidateNum = Number(candidateText);
      if (getRiskTier(candidateNum, result.lowCutoff, result.highCutoff) === result.riskLevel) {
        return {
          text: candidateText === "-0.00" ? "0.00" : candidateText,
          decimals: decimals,
          extendedPrecision: decimals > 2,
        };
      }
    }

    // Trường hợp cực hiếm nằm sát ngưỡng hơn 10^-6: cắt số không làm tròn vượt ngưỡng.
    var factor = Math.pow(10, 6);
    var truncated = Math.floor(rawValue * factor) / factor;
    if (getRiskTier(truncated, result.lowCutoff, result.highCutoff) === result.riskLevel) {
      return {
        text: truncated.toFixed(6),
        decimals: 6,
        extendedPrecision: true,
      };
    }

    return {
      text: rawValue.toFixed(6),
      decimals: 6,
      extendedPrecision: true,
    };
  }

  /**
   * Tính tỷ lệ phần trăm cho thanh màu 3 vùng và vị trí dấu chỉ.
   */
  function computeScaleGeometry(rawValue, interpretation) {
    var lowPct = (interpretation.lowCutoff / SCALE_MAX) * 100;
    var highEndPct = (interpretation.highCutoff / SCALE_MAX) * 100;
    var midPct = highEndPct - lowPct;
    var highPct = 100 - highEndPct;

    var rawMarkerPct = (rawValue / SCALE_MAX) * 100;
    var markerPct = Math.min(Math.max(rawMarkerPct, 1.5), 98.5);

    // Bảo đảm dấu chỉ nằm đúng phía của vạch ngăn khi giá trị cực sát ngưỡng.
    if (interpretation.riskLevel === "low" && markerPct >= lowPct - 0.5) {
      markerPct = Math.max(1.5, lowPct - 0.8);
    } else if (interpretation.riskLevel === "intermediate") {
      if (markerPct < lowPct + 0.5) {
        markerPct = lowPct + 0.8;
      } else if (markerPct > highEndPct - 0.5) {
        markerPct = highEndPct - 0.8;
      }
    } else if (interpretation.riskLevel === "high" && markerPct <= highEndPct + 0.5) {
      markerPct = Math.min(98.5, highEndPct + 0.8);
    }

    return {
      lowWidthPct: lowPct,
      midWidthPct: midPct,
      highWidthPct: highPct,
      lowTickPct: lowPct,
      highTickPct: highEndPct,
      markerPct: markerPct,
    };
  }

  /**
   * Kiểm tra ứng dụng có đang chạy ở chế độ độc lập (PWA standalone) hay không.
   */
  function isStandaloneMode(win, nav) {
    var w = win || (typeof window !== "undefined" ? window : null);
    var n = nav || (typeof navigator !== "undefined" ? navigator : null);

    if (w && typeof w.matchMedia === "function") {
      if (w.matchMedia("(display-mode: standalone)").matches) {
        return true;
      }
    }

    if (n && n.standalone === true) {
      return true;
    }

    return false;
  }

  var api = {
    parseLocalizedNumber: parseLocalizedNumber,
    validateInputs: validateInputs,
    calculateFib4: calculateFib4,
    formatFib4: formatFib4,
    interpretFib4: interpretFib4,
    formatFib4ForDisplay: formatFib4ForDisplay,
    computeScaleGeometry: computeScaleGeometry,
    isStandaloneMode: isStandaloneMode,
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
    var precisionNoteEl = document.getElementById("precision-note");
    var resultNoteEl = document.getElementById("result-note");
    var unitWarningEl = document.getElementById("unit-warning");

    var interpretationBox = document.getElementById("interpretation-box");
    var riskBadgeEl = document.getElementById("risk-badge");
    var riskScaleEl = document.getElementById("risk-scale");
    var segLowEl = document.getElementById("scale-segment-low");
    var segMidEl = document.getElementById("scale-segment-intermediate");
    var segHighEl = document.getElementById("scale-segment-high");
    var markerEl = document.getElementById("scale-marker");
    var tickLowEl = document.getElementById("scale-tick-low");
    var tickHighEl = document.getElementById("scale-tick-high");
    var ageAdvisoryEl = document.getElementById("age-advisory");
    var clinicalGuidanceEl = document.getElementById("clinical-guidance");
    var interpretationTextEl = document.getElementById("interpretation-text");
    var recommendationTextEl = document.getElementById("recommendation-text");
    var highRiskCaveatEl = document.getElementById("high-risk-caveat");
    var activeThresholdTextEl = document.getElementById("active-threshold-text");
    var activeEtiologyTextEl = document.getElementById("active-etiology-text");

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
      'Nhập đủ 4 thông số hợp lệ và nhấn <strong>Tính FIB-4</strong> để xem kết quả và phiên giải.';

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
      resultPanel.classList.remove(
        "has-result",
        "risk-low",
        "risk-intermediate",
        "risk-high",
        "risk-advisory"
      );
      resultValueEl.classList.add("is-empty");
      resultValueEl.textContent = "—";
      precisionNoteEl.hidden = true;
      precisionNoteEl.textContent = "";
      resultNoteEl.hidden = false;
      resultNoteEl.innerHTML = defaultResultNote;

      interpretationBox.hidden = true;
      riskBadgeEl.textContent = "";
      riskBadgeEl.className = "risk-badge";
      riskScaleEl.hidden = true;
      markerEl.className = "scale-marker";
      ageAdvisoryEl.hidden = true;
      ageAdvisoryEl.textContent = "";
      clinicalGuidanceEl.hidden = true;
      interpretationTextEl.textContent = "";
      recommendationTextEl.textContent = "";
      highRiskCaveatEl.hidden = true;
      highRiskCaveatEl.textContent = "";
      activeThresholdTextEl.textContent = "";
      activeEtiologyTextEl.textContent = "";
    }

    function showResult(rawValue, age) {
      var display = formatFib4ForDisplay(rawValue, age);
      var interpretation = interpretFib4(rawValue, age);

      clearResult();
      resultPanel.classList.add("has-result");
      resultValueEl.classList.remove("is-empty");
      resultValueEl.textContent = display.text;
      resultNoteEl.hidden = true;

      if (display.extendedPrecision) {
        precisionNoteEl.textContent =
          "Hiển thị " +
          display.decimals +
          " chữ số thập phân để phản ánh chính xác vị trí so với điểm cắt (phân loại dùng giá trị chưa làm tròn).";
        precisionNoteEl.hidden = false;
      }

      if (!interpretation) {
        return;
      }

      interpretationBox.hidden = false;
      riskBadgeEl.textContent = interpretation.badgeLabel;

      if (!interpretation.isStratified) {
        resultPanel.classList.add("risk-advisory");
        riskBadgeEl.classList.add("badge-advisory");
        ageAdvisoryEl.textContent = interpretation.warning;
        ageAdvisoryEl.hidden = false;
        return;
      }

      resultPanel.classList.add("risk-" + interpretation.riskLevel);
      riskBadgeEl.classList.add("badge-" + interpretation.riskLevel);

      var geometry = computeScaleGeometry(rawValue, interpretation);
      segLowEl.style.width = geometry.lowWidthPct + "%";
      segMidEl.style.width = geometry.midWidthPct + "%";
      segHighEl.style.width = geometry.highWidthPct + "%";

      tickLowEl.textContent = interpretation.lowCutoff.toFixed(2);
      tickLowEl.style.left = geometry.lowTickPct + "%";
      tickHighEl.textContent = interpretation.highCutoff.toFixed(2);
      tickHighEl.style.left = geometry.highTickPct + "%";

      markerEl.style.left = geometry.markerPct + "%";
      markerEl.classList.add("marker-" + interpretation.riskLevel);
      riskScaleEl.hidden = false;

      interpretationTextEl.textContent = interpretation.interpretation;
      recommendationTextEl.textContent = "";
      if (interpretation.recommendationItems && interpretation.recommendationItems.length > 1) {
        var ul = document.createElement("ul");
        ul.className = "guidance-list";
        for (var idx = 0; idx < interpretation.recommendationItems.length; idx += 1) {
          var li = document.createElement("li");
          li.textContent = interpretation.recommendationItems[idx];
          ul.appendChild(li);
        }
        recommendationTextEl.appendChild(ul);
      } else {
        recommendationTextEl.textContent = interpretation.recommendation;
      }
      activeThresholdTextEl.textContent = interpretation.thresholdText;
      activeEtiologyTextEl.textContent = interpretation.etiologyText;

      if (interpretation.clinicalCaveat) {
        highRiskCaveatEl.textContent = interpretation.clinicalCaveat;
        highRiskCaveatEl.hidden = false;
      }

      clinicalGuidanceEl.hidden = false;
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

      showResult(fib4, validation.values.age);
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

    initPwaInstall();
    registerServiceWorker();
  }

  function initPwaInstall() {
    var installSection = document.getElementById("install-section");
    var installBtn = document.getElementById("install-btn");
    var installGuide = document.getElementById("install-guide");

    if (!installSection || !installBtn) {
      return;
    }

    // Ẩn toàn bộ khu vực cài đặt khi ứng dụng đã mở ở chế độ standalone.
    if (isStandaloneMode()) {
      installSection.hidden = true;
      return;
    }

    installSection.hidden = false;

    // Trên iOS (Safari không hỗ trợ beforeinstallprompt), mở sẵn hướng dẫn cài đặt ngắn gọn nếu cần.
    var ua = typeof navigator !== "undefined" && navigator.userAgent ? navigator.userAgent : "";
    var isIos = /iPad|iPhone|iPod/.test(ua);
    if (isIos && installGuide) {
      installGuide.open = true;
    }

    var deferredPrompt = null;

    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredPrompt = event;
      installBtn.hidden = false;
      installSection.hidden = false;
    });

    installBtn.addEventListener("click", function () {
      if (!deferredPrompt) {
        return;
      }
      installBtn.disabled = true;
      deferredPrompt.prompt();
      deferredPrompt.userChoice
        .then(function (choiceResult) {
          if (choiceResult && choiceResult.outcome === "accepted") {
            installSection.hidden = true;
          }
        })
        .catch(function () {
          // Bỏ qua lỗi hộp thoại cài đặt bị hủy.
        })
        .finally(function () {
          deferredPrompt = null;
          installBtn.disabled = false;
          installBtn.hidden = true;
        });
    });

    window.addEventListener("appinstalled", function () {
      deferredPrompt = null;
      installBtn.hidden = true;
      installSection.hidden = true;
    });

    if (typeof window.matchMedia === "function") {
      var standaloneQuery = window.matchMedia("(display-mode: standalone)");
      var handleDisplayChange = function (e) {
        if (e.matches) {
          installSection.hidden = true;
        }
      };
      if (typeof standaloneQuery.addEventListener === "function") {
        standaloneQuery.addEventListener("change", handleDisplayChange);
      }
    }
  }

  function registerServiceWorker() {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    // Chỉ đăng ký Service Worker trên HTTPS hoặc localhost (tránh lỗi khi mở file:// trực tiếp).
    var protocol = window.location && window.location.protocol;
    var hostname = window.location && window.location.hostname;
    var isSecureOrigin =
      protocol === "https:" || hostname === "localhost" || hostname === "127.0.0.1";

    if (!isSecureOrigin) {
      return;
    }

    function doRegister() {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {
        // Không làm gián đoạn ứng dụng nếu trình duyệt không cho phép đăng ký Service Worker.
      });
    }

    if (document.readyState === "complete") {
      doRegister();
    } else {
      window.addEventListener("load", doRegister);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})(typeof window !== "undefined" ? window : globalThis);
