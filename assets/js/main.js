/* ============================================================
   سكربت الموقع — بدون أي مكتبات خارجية
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 1. الوضع الليلي / النهاري ---------- */
  var root = document.documentElement;
  var themeBtn = document.getElementById("theme-toggle");

  function setTheme(mode) {
    root.setAttribute("data-theme", mode);
    try { localStorage.setItem("theme", mode); } catch (e) {}
    if (themeBtn) {
      themeBtn.setAttribute("aria-label", mode === "dark" ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي");
    }
  }

  if (themeBtn) {
    setTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
    themeBtn.addEventListener("click", function () {
      setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  }

  /* ---------- 2. قائمة الجوال ---------- */
  var menuBtn = document.getElementById("menu-toggle");
  var nav = document.getElementById("nav");
  // مسار ملف الأيقونات يختلف بين الصفحة الرئيسية ومجلّد المقالات
  var iconBase = (document.body && document.body.getAttribute("data-icons")) || "assets/icons.svg";

  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      var use = menuBtn.querySelector("use");
      if (use) use.setAttribute("href", iconBase + (open ? "#close" : "#menu"));
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
        var use = menuBtn.querySelector("use");
        if (use) use.setAttribute("href", iconBase + "#menu");
      }
    });
  }

  /* ---------- 3. تصفية المقالات والبحث (صفحة المدونة) ---------- */
  var grid = document.getElementById("posts-grid");
  var search = document.getElementById("post-search");
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var emptyState = document.getElementById("empty-state");

  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll("[data-post]"));
    var activeTag = "";

    function applyFilters() {
      var q = search ? search.value.trim().toLowerCase() : "";
      var shown = 0;

      cards.forEach(function (card) {
        var title = (card.getAttribute("data-title") || "").toLowerCase();
        var excerpt = (card.getAttribute("data-excerpt") || "").toLowerCase();
        var tags = (card.getAttribute("data-tags") || "").toLowerCase();

        var okQuery = !q || title.indexOf(q) > -1 || excerpt.indexOf(q) > -1 || tags.indexOf(q) > -1;
        var okTag = !activeTag || tags.split("|").indexOf(activeTag.toLowerCase()) > -1;
        var visible = okQuery && okTag;

        card.style.display = visible ? "" : "none";
        if (visible) shown++;
      });

      if (emptyState) emptyState.classList.toggle("is-visible", shown === 0);
    }

    if (search) {
      search.addEventListener("input", applyFilters);
      // دعم اختصار البحث
      document.addEventListener("keydown", function (e) {
        if (e.key === "/" && document.activeElement !== search) {
          e.preventDefault();
          search.focus();
        }
      });
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var tag = chip.getAttribute("data-filter") || "";
        activeTag = tag === "" || activeTag === tag ? "" : tag;
        chips.forEach(function (c) {
          var cTag = c.getAttribute("data-filter") || "";
          c.setAttribute("aria-pressed", cTag === activeTag ? "true" : "false");
        });
        applyFilters();
      });
    });
  }

  /* ---------- 4. شريط تقدّم القراءة (صفحة المقال) ---------- */
  var progress = document.getElementById("progress");
  if (progress) {
    var onScroll = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      progress.style.width = pct + "%";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 5. نسخ رابط المقال ---------- */
  var copyBtn = document.getElementById("copy-link");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var url = location.href;
      var done = function () {
        var label = copyBtn.querySelector("span");
        if (!label) return;
        var old = label.textContent;
        label.textContent = "تم النسخ ✓";
        setTimeout(function () { label.textContent = old; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () { prompt("انسخ الرابط:", url); });
      } else {
        prompt("انسخ الرابط:", url);
      }
    });
  }

  /* ---------- 6. ظهور تدريجي للعناصر ---------- */
  var revealItems = document.querySelectorAll(".reveal");
  if (revealItems.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    revealItems.forEach(function (el) { io.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- 7. سنة الحقوق تلقائياً ---------- */
  var yearEl = document.querySelectorAll("[data-year]");
  yearEl.forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
