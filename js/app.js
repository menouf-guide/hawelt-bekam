/* «حوّلت بكام؟» — static-site behaviour (no server needed).
   Rates: fetched live from open.er-api.com on open; if that fails,
   the local data/rates.json (refreshed hourly by GitHub Actions)
   is used. Alerts live in localStorage for now — see
   js/firebase-config.js and README for the Firebase step. */
(function () {
  "use strict";
  var BASE = window.HB_BASE || "";
  var CURRENCIES = {
    USD: { name: "دولار أمريكي", short: "الدولار", unit: "دولار" },
    SAR: { name: "ريال سعودي", short: "الريال", unit: "ريال" },
    AED: { name: "درهم إماراتي", short: "الدرهم", unit: "درهم" },
    KWD: { name: "دينار كويتي", short: "الدينار", unit: "دينار" },
    QAR: { name: "ريال قطري", short: "القطري", unit: "ريال قطري" },
    EUR: { name: "يورو", short: "اليورو", unit: "يورو" },
    GBP: { name: "جنيه إسترليني", short: "الإسترليني", unit: "جنيه إسترليني" }
  };
  var state = { code: "SAR", rates: null, fetchedAt: null, sourceUpdatedAt: null, history: [] };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmtRate(n) { return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function fmtMoney(n) {
    return n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: n < 100 ? 2 : 0 });
  }
  function fmtDateTime(iso) {
    try {
      return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
        day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit"
      }).format(new Date(iso));
    } catch (e) { return iso; }
  }

  /* ---------- Theme (night default, day twin, saved) ---------- */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("hawelt-theme", theme); } catch (e) {}
    $all("[data-theme-icon]").forEach(function (el) { el.textContent = theme === "night" ? "☀" : "🌙"; });
    $all("[data-banner-img]").forEach(function (img) {
      img.src = theme === "night" ? window.HB_BANNER_NIGHT : window.HB_BANNER_DAY;
    });
    $all("[data-theme-set]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-theme-set") === theme);
    });
  }
  applyTheme(document.documentElement.dataset.theme === "day" ? "day" : "night");
  $all("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyTheme(document.documentElement.dataset.theme === "night" ? "day" : "night");
    });
  });
  $all("[data-theme-set]").forEach(function (btn) {
    btn.addEventListener("click", function () { applyTheme(btn.getAttribute("data-theme-set")); });
  });

  /* ---------- Alerts (localStorage) ---------- */
  function loadAlerts() {
    try { return JSON.parse(localStorage.getItem("hawelt-alerts") || "[]"); } catch (e) { return []; }
  }
  function saveAlerts(alerts) {
    try { localStorage.setItem("hawelt-alerts", JSON.stringify(alerts)); } catch (e) {}
  }
  function alertReached(a) {
    return state.rates && state.rates[a.code] != null && state.rates[a.code] >= a.targetRate;
  }
  function renderBadges() {
    var reached = loadAlerts().filter(alertReached).length;
    $all("[data-alert-badge]").forEach(function (b) {
      b.hidden = reached === 0;
      b.textContent = reached;
    });
  }
  function alertItem(a) {
    var cur = CURRENCIES[a.code] || { short: a.code };
    var reached = alertReached(a);
    var li = document.createElement("li");
    var span = document.createElement("span");
    span.textContent = "نبّهني لما " + cur.short + " يوصل " + fmtRate(a.targetRate) + " جنيه";
    if (reached) {
      var tag = document.createElement("span");
      tag.className = "reached";
      tag.textContent = " — وصل للسعر المستهدف ✔";
      span.appendChild(tag);
    }
    var del = document.createElement("button");
    del.type = "button"; del.className = "alert-del"; del.textContent = "🗑";
    del.setAttribute("aria-label", "حذف التنبيه");
    del.addEventListener("click", function () {
      saveAlerts(loadAlerts().filter(function (x) { return x.id !== a.id; }));
      renderAlerts();
    });
    li.appendChild(span); li.appendChild(del);
    return li;
  }
  function renderAlerts() {
    var alerts = loadAlerts();
    $all("[data-alert-list]").forEach(function (ul) {
      ul.innerHTML = "";
      alerts.filter(function (a) { return a.code === state.code; })
        .forEach(function (a) { ul.appendChild(alertItem(a)); });
    });
    var box = $("[data-account-alerts]");
    if (box) {
      box.innerHTML = "";
      if (!alerts.length) {
        var p = document.createElement("p");
        p.textContent = "لسه معملتش تنبيهات. من الحاسبة اضغط «نبّهني لما السعر يعلى» وحدّد السعر اللي مستنيه، وهنعلّمك هنا أول ما يوصله.";
        var a = document.createElement("a");
        a.className = "btn-official"; a.href = BASE + "transfers.html";
        a.textContent = "اعمل تنبيه من الحاسبة";
        box.appendChild(p); box.appendChild(a);
      } else {
        var ul = document.createElement("ul");
        ul.className = "alert-list card";
        alerts.forEach(function (al) { ul.appendChild(alertItem(al)); });
        box.appendChild(ul);
      }
    }
    renderBadges();
  }

  /* ---------- Rates ---------- */
  function egpRatesFromApi(data) {
    var out = {};
    Object.keys(CURRENCIES).forEach(function (code) {
      if (data.rates && data.rates.EGP && data.rates[code]) {
        out[code] = data.rates.EGP / data.rates[code];
      }
    });
    return out;
  }
  function fetchLive() {
    return fetch("https://open.er-api.com/v6/latest/USD")
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (data) {
        if (data.result !== "success") throw new Error("api");
        return {
          rates: egpRatesFromApi(data),
          fetchedAt: new Date().toISOString(),
          sourceUpdatedAt: data.time_last_update_utc
            ? new Date(data.time_last_update_utc).toISOString() : null
        };
      });
  }
  function fetchFallback() {
    return fetch(BASE + "data/rates.json")
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (data) {
        return { rates: data.rates, fetchedAt: data.fetchedAt, sourceUpdatedAt: data.sourceUpdatedAt };
      });
  }
  function loadHistory() {
    return fetch(BASE + "data/history.json")
      .then(function (r) { return r.ok ? r.json() : { history: [] }; })
      .then(function (data) { state.history = data.history || []; renderHistory(); })
      .catch(function () { state.history = []; });
  }
  function changeFor(code) {
    if (!state.rates || state.rates[code] == null || state.history.length < 2) return null;
    var prev = state.history[state.history.length - 2];
    if (!prev.rates || prev.rates[code] == null) return null;
    return state.rates[code] - prev.rates[code];
  }
  function setChangeChip(el, change) {
    if (!el) return;
    if (change == null || Math.abs(change) < 0.005) { el.hidden = true; return; }
    el.hidden = false;
    el.className = "change-chip " + (change >= 0 ? "up" : "down");
    el.textContent = (change >= 0 ? "▲ +" : "▼ ") + change.toFixed(2);
  }

  function renderRates() {
    if (!state.rates) return;
    Object.keys(CURRENCIES).forEach(function (code) {
      $all('[data-rate-of="' + code + '"]').forEach(function (el) {
        el.textContent = state.rates[code] != null ? fmtRate(state.rates[code]) : "—";
      });
      $all('[data-change-of="' + code + '"]').forEach(function (el) {
        setChangeChip(el, changeFor(code));
      });
    });
    $all("[data-rates-updated]").forEach(function (el) {
      el.textContent = "آخر تحديث: " + fmtDateTime(state.fetchedAt);
    });
    $all("[data-rates-source-time]").forEach(function (el) {
      el.textContent = state.sourceUpdatedAt ? fmtDateTime(state.sourceUpdatedAt) : "—";
    });
    renderCalc();
    renderAlerts();
    renderHistory();
  }

  function loadRates() {
    return fetchLive()
      .catch(function () { return fetchFallback(); })
      .then(function (data) {
        state.rates = data.rates;
        state.fetchedAt = data.fetchedAt;
        state.sourceUpdatedAt = data.sourceUpdatedAt;
        renderRates();
      })
      .catch(function () {
        $all("[data-calc-error]").forEach(function (el) {
          el.hidden = false;
          el.textContent = "تعذّر جلب الأسعار دلوقتي. تأكد من اتصالك وحاول تاني.";
        });
        $all("[data-rates-updated]").forEach(function (el) {
          el.textContent = "تعذّر تحديث الأسعار دلوقتي.";
        });
      });
  }
  $all("[data-rates-refresh]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.disabled = true; btn.textContent = "بيتحدّث…";
      loadRates().then(function () { btn.disabled = false; btn.textContent = "حدّث"; });
    });
  });

  /* ---------- Calculator ---------- */
  var amountInput = $("#amount-input");
  var currencySelect = $("#currency-select");
  function setCurrency(code) {
    if (!CURRENCIES[code]) return;
    state.code = code;
    if (currencySelect) currencySelect.value = code;
    $all("[data-cur]").forEach(function (chip) {
      var active = chip.getAttribute("data-cur") === code;
      chip.classList.toggle("active", active);
      chip.setAttribute("aria-pressed", active ? "true" : "false");
    });
    $all("[data-cur-unit]").forEach(function (el) { el.textContent = CURRENCIES[code].unit; });
    $all("[data-cur-short]").forEach(function (el) { el.textContent = CURRENCIES[code].short; });
    renderCalc();
    renderAlerts();
    renderHistory();
  }
  function renderCalc() {
    if (!amountInput) return;
    var amount = Number(String(amountInput.value).replace(/,/g, "")) || 0;
    var rate = state.rates ? state.rates[state.code] : null;
    var rateEl = $("[data-rate-value]"), resultEl = $("[data-result-value]");
    if (rateEl) rateEl.textContent = rate != null ? fmtRate(rate) : "…";
    if (resultEl) resultEl.textContent = rate != null ? fmtMoney(amount * rate) : "…";
    setChangeChip($("[data-rate-change]"), changeFor(state.code));
    var cur = $("[data-alert-current]");
    if (cur) cur.textContent = rate != null ? "السعر الحالي " + fmtRate(rate) + " جنيه" : "";
    var target = $("#target-rate");
    if (target && rate != null) target.placeholder = fmtRate(rate + 0.5);
  }
  if (amountInput) {
    amountInput.addEventListener("input", function () {
      amountInput.value = amountInput.value.replace(/[^\d.]/g, "");
      renderCalc();
    });
  }
  if (currencySelect) {
    currencySelect.addEventListener("change", function () { setCurrency(currencySelect.value); });
  }
  $all("[data-cur]").forEach(function (chip) {
    chip.addEventListener("click", function () { setCurrency(chip.getAttribute("data-cur")); });
  });
  $all("[data-rate-card]").forEach(function (card) {
    card.addEventListener("click", function () {
      setCurrency(card.getAttribute("data-rate-card"));
      var calc = $(".calc");
      if (calc) calc.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* Alert form */
  var alertToggle = $("[data-alert-toggle]"), alertForm = $("[data-alert-form]");
  if (alertToggle && alertForm) {
    alertToggle.addEventListener("click", function () {
      var open = alertForm.hidden;
      alertForm.hidden = !open;
      alertToggle.setAttribute("aria-expanded", open ? "true" : "false");
      var saved = $("[data-alert-saved]"); if (saved) saved.textContent = "";
    });
  }
  var alertSave = $("[data-alert-save]");
  if (alertSave) {
    alertSave.addEventListener("click", function () {
      var target = $("#target-rate"), err = $("[data-alert-error]"), saved = $("[data-alert-saved]");
      var value = Number(target.value);
      if (!value || value <= 0) {
        if (err) err.textContent = "اكتب السعر المستهدف بالأرقام، مثال: 15";
        return;
      }
      if (err) err.textContent = "";
      var alerts = loadAlerts();
      alerts.push({ id: Date.now(), code: state.code, targetRate: value });
      saveAlerts(alerts);
      if (saved) {
        saved.textContent = "اتحفظ التنبيه: هنعلّمك هنا أول ما " + CURRENCIES[state.code].short +
          " يوصل " + fmtRate(value) + " جنيه أو أكتر.";
      }
      target.value = "";
      if (alertForm) alertForm.hidden = true;
      renderAlerts();
    });
  }

  /* ---------- History ---------- */
  function renderHistory() {
    var box = $("[data-history]");
    if (!box) return;
    var rows = state.history.filter(function (h) { return h.rates && h.rates[state.code] != null; });
    if (rows.length < 2) {
      box.innerHTML = "<p>سجل الأسعار اليومي بيتبني من النهارده، وكل يوم هيتضاف سعر جديد هنا تلقائيًا عشان تقارن وتختار وقت التحويل الصح.</p>";
      return;
    }
    var html = '<table class="history-table"><thead><tr><th>اليوم</th><th>سعر ' +
      CURRENCIES[state.code].short + ' بالجنيه</th></tr></thead><tbody>';
    rows.slice(-14).reverse().forEach(function (h) {
      html += "<tr><td>" + h.date + '</td><td dir="ltr">' + fmtRate(h.rates[state.code]) + "</td></tr>";
    });
    box.innerHTML = html + "</tbody></table>";
  }

  /* ---------- Guide search + portal filter ---------- */
  function normalizeArabic(text) {
    return String(text)
      .replace(/[ً-ٰٟ]/g, "")
      .replace(/[إأآا]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .toLowerCase().trim();
  }
  function searchGuides(query, portal) {
    var words = normalizeArabic(query).split(/\s+/).filter(Boolean);
    return (window.HB_GUIDES || []).filter(function (g) {
      if (portal && portal !== "all" && g.portal !== portal) return false;
      var hay = normalizeArabic(g.title + " " + (g.keywords || "") + " " + g.intro);
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
  }
  $all("[data-guide-search]").forEach(function (box) {
    var input = $("input", box), results = $("[data-search-results]", box);
    var portal = box.getAttribute("data-portal") || "all";
    input.addEventListener("input", function () {
      var q = input.value.trim();
      // Portal pages also filter the visible card grid.
      var grid = $("[data-portal-grid]");
      if (grid && portal !== "all") {
        var ids = {};
        searchGuides(q, portal).forEach(function (g) { ids[g.id] = true; });
        var visible = 0;
        $all(".guide-card", grid).forEach(function (card) {
          var id = (card.getAttribute("href") || "").replace(/^.*guides\//, "").replace(/\.html$/, "");
          var show = !q || ids[id];
          card.style.display = show ? "" : "none";
          if (show) visible++;
        });
        var empty = $("[data-portal-empty]");
        if (empty) empty.hidden = visible !== 0;
      }
      if (!q) { results.hidden = true; results.innerHTML = ""; return; }
      var found = searchGuides(q, portal).slice(0, 8);
      results.hidden = false;
      if (!found.length) {
        results.innerHTML = "<p>ملقيناش دليل بالاسم ده. جرّب كلمة أبسط زي «جواز» أو «فيزا» أو «كفالة».</p>";
        return;
      }
      results.innerHTML = found.map(function (g) {
        return '<a href="' + BASE + "guides/" + g.id + '.html"><span class="sr-title">' + g.title +
          '</span><span class="sr-portal">' + (g.portal === "abroad" ? "أنا بره مصر" : "هسافر من مصر") +
          "</span></a>";
      }).join("");
    });
  });

  /* ---------- Housing down-payment calculator ---------- */
  var aptPrice = $("#apt-price"), aptDown = $("#apt-down"), aptYears = $("#apt-years");
  function renderApt() {
    if (!aptPrice) return;
    var price = Number(aptPrice.value) || 0;
    var pct = Number(aptDown.value) || 0;
    var years = Number(aptYears.value) || 0;
    var down = price * pct / 100;
    var monthly = years > 0 ? (price - down) / (years * 12) : 0;
    var dEl = $("[data-apt-down-value]"), mEl = $("[data-apt-monthly]");
    if (dEl) dEl.textContent = fmtMoney(down);
    if (mEl) mEl.textContent = fmtMoney(monthly);
  }
  [aptPrice, aptDown, aptYears].forEach(function (el) {
    if (el) el.addEventListener("input", function () {
      el.value = el.value.replace(/[^\d.]/g, ""); renderApt();
    });
  });
  renderApt();

  /* ---------- Init ---------- */
  setCurrency("SAR");
  renderAlerts();
  loadHistory();
  loadRates();
})();
