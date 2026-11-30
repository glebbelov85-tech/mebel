/* =====================================================================================================
   Набор "Витрина" - поведение. Один файл без зависимостей, подключается с defer.
   Всё включается разметкой (атрибутами и классами), код писать не нужно. Что умеет:

   качество      html[data-q] 2/1/0 по устройству, ?kach=lite|max для проверки; снижает сам, если кадры тормозят
   ожидание      <html class="v-wait"> - тонкая линия, пока не загружены шрифты и картинки [data-v-preload]
   заставка      .v-zs - космос, знак, название вспыхивает, "Войти" с завитушками, уход шторкой
   кольца        <html data-v-rings="Загружаю фото"> или Vitrina.rings.on("...") / .off() - красивая загрузка
   шапка         .v-head[data-v-fade] - подложка проявляется за первые 220 px прокрутки
   меню          [data-v-menu] открывает .v-menu; закрытие стрелкой, по фону, Esc
   первый экран  [data-v-chars] - печать по буквам, [data-v-words] - слова поднимаются
   появление     .v-rv - проявляется при прокрутке, .v-card.v-rv - фото открывается шторкой
   видео-фон     .v-fon[data-video-t][data-video-w][data-kadr-t][data-kadr-w] или .v-fon[data-foto="a.jpg,b.jpg"]
   тихий фон     .v-quiet[data-foto="..."] - тёмные фото медленно сменяются, грузятся лениво
   цифры         [data-v-count="1250"] - дорастают до значения, когда видны
   окна          [data-v-open="#id"] открывает .v-modal/.v-panel/.v-sheet, [data-v-close] закрывает
   сегменты      .v-seg - кнопки-переключатель
   просмотр фото [data-v-gal] вокруг карточек с data-full - фото на весь экран, стрелки, свайп, счётчик
   подсказка     Vitrina.toast("Сохранено")
   значки        <svg class="v-i"><use href="#i-wa"/></svg> - набор значков вставляется сам

   Темы и шрифты для проверки: ?tema=grafit&shrift=moda в адресе страницы.
   ===================================================================================================== */
(function () {
  "use strict";
  var D = document, H = D.documentElement, W = window;
  var V = W.Vitrina = W.Vitrina || {};
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var mqR = W.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var cn = navigator.connection || {};
  var qs = location.search;

  /* ---------- тема и шрифт из адреса (для проверки и показа) ---------- */
  var pt = (/[?&]tema=([\w-]+)/.exec(qs) || [])[1], ps = (/[?&]shrift=([\w-]+)/.exec(qs) || [])[1];
  if (pt) H.setAttribute("data-tema", pt);
  if (ps) H.setAttribute("data-shrift", ps);
  V.setTema = function (t) { if (t && t !== "kino") H.setAttribute("data-tema", t); else H.removeAttribute("data-tema"); };
  V.setShrift = function (s) { if (s && s !== "klassika") H.setAttribute("data-shrift", s); else H.removeAttribute("data-shrift"); };

  /* ---------- 1. качество под устройство ---------- */
  var Q = (function () {
    var f = (/[?&]kach=(\w+)/.exec(qs) || [])[1];
    if (f === "max") return 2; if (f === "lite") return 0;
    if (mqR.matches || cn.saveData) return 0;
    var c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4;
    if (m <= 2 || c <= 2) return 0;
    var q = (m <= 3 || c <= 4) ? 1 : 2;
    try { var s = sessionStorage.getItem("v-q"); if (s !== null) q = Math.min(q, +s); } catch (e) {}
    return q;
  })();
  H.setAttribute("data-q", Q);
  V.q = function () { return +H.getAttribute("data-q"); };
  V.reduce = function () { return mqR.matches; };
  // замер кадров на входе: если больше 30% кадров дольше 34 мс (после 40 кадров) - уровень ниже, до конца сеанса
  function measure(ms) {
    if (/kach=/.test(qs) || V.q() === 0 || !W.requestAnimationFrame) return;
    var n = 0, slow = 0, last = 0, end = performance.now() + ms;
    (function f(t) {
      if (last) { n++; if (t - last > 34) slow++; }
      last = t;
      if (t < end) return requestAnimationFrame(f);
      if (n >= 40 && slow / n > .3) {
        var q = Math.max(0, V.q() - 1); H.setAttribute("data-q", q);
        try { sessionStorage.setItem("v-q", q); } catch (e) {}
      }
    })(0);
    requestAnimationFrame(function (t) { last = t; });
  }

  /* ---------- 2. значки (контур 1.5, цвет текста) ---------- */
  var IC = {
    wa: '<path d="M4.4 19.6l1.2-3.7A8 8 0 1 1 8.3 18.5z"/><path d="M9.2 8.6c.2-.5.6-.6.9-.6h.5c.2 0 .4.1.5.4l.6 1.5c.1.2 0 .5-.1.6l-.5.6c.4.9 1.2 1.7 2.2 2.2l.6-.5c.2-.2.4-.2.6-.1l1.5.6c.3.1.4.3.4.5v.5c0 .4-.2.7-.6.9-1 .5-3 .2-4.6-1.4S8.7 9.6 9.2 8.6z"/>',
    tg: '<path d="M21 4L3 11.2l6 2M21 4l-3.2 16-6.3-5.2M21 4L9 13.2v5.3l2.5-3.7"/>',
    vk: '<path d="M3 7.2h3c.5 3.4 2 5.4 3.4 5.9V7.2h3v3.5c1.5-.3 3-2 3.5-3.5h3c-.5 2.3-2.2 4.2-3.5 5 1.3.6 3.2 2.2 4 4.6h-3.2c-.7-1.6-2-2.9-3.8-3.1v3.1h-.4C8.3 16.8 4.1 13.9 3 7.2z"/>',
    tel: '<path d="M5.2 4h3l1.5 4-2 1.3a11 11 0 0 0 7 7l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 3.2 6a2 2 0 0 1 2-2z"/>',
    max: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 15.2V9l3.5 4 3.5-4v6.2"/>',
    mail: '<path d="M3.5 6h17v12h-17zM3.5 6.5l8.5 6.5 8.5-6.5"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.3"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    up: '<path d="M5 15l7-7 7 7"/>', down: '<path d="M5 9l7 7 7-7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
    geo: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.5"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    home: '<path d="M4 20V10l8-6 8 6v10M9.5 20v-6h5v6"/>',
    mark: '<path d="M12 2.8L21.2 12 12 21.2 2.8 12z"/><path d="M12 7.2L16.8 12 12 16.8 7.2 12z"/>'
  };
  V.svg = {
    close: '<svg viewBox="0 0 40 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h33M29 5.5L36 12l-7 6.5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    ic: function (n) { return '<svg class="v-i" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || "") + "</svg>"; }
  };
  V.icons = IC;
  function sprite() {
    if ($("#v-sprite")) return;
    var s = '<svg id="v-sprite" xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">';
    for (var k in IC) s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + IC[k] + "</symbol>";
    D.body.insertAdjacentHTML("afterbegin", s + "</svg>");
  }

  /* ---------- 3. готовность страницы ---------- */
  var readyFns = [], isReady = false;
  V.ready = function (fn) { if (isReady) fn(); else readyFns.push(fn); };
  function fire(name, detail) { try { W.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {} }
  function whenLoaded(cb) {
    var imgs = $$("img[data-v-preload],[data-v-preload][data-bg]"), left = imgs.length + 1, done = false;
    var go = function () { if (done) return; done = true; requestAnimationFrame(function () { requestAnimationFrame(cb); }); };
    var one = function () { if (--left <= 0) go(); };
    imgs.forEach(function (el) {
      var src = el.tagName === "IMG" ? (el.currentSrc || el.src) : el.getAttribute("data-bg");
      if (el.tagName === "IMG" && el.complete) return one();
      var im = new Image(); im.onload = im.onerror = one; im.src = src;
    });
    (D.fonts && D.fonts.ready ? D.fonts.ready : Promise.resolve()).then(one, one);
    setTimeout(go, 3500);
  }
  function setReady() {
    H.classList.remove("v-wait"); H.classList.add("v-ready"); isReady = true;
    readyFns.splice(0).forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    fire("v:ready");
  }

  /* ---------- 4. буквы и слова первого экрана ---------- */
  function split() {
    $$("[data-v-chars]").forEach(function (el) {
      if (el.getAttribute("data-v-split")) return; el.setAttribute("data-v-split", "1");
      var t = el.textContent, t0 = el.getAttribute("data-v-chars"); el.setAttribute("aria-label", t); el.textContent = "";
      if (t0) el.style.setProperty("--t0", t0 + "s");
      t.split("").forEach(function (ch, i) {
        var s = D.createElement("span"); s.className = "v-ch"; s.style.setProperty("--c", i); s.textContent = ch; s.setAttribute("aria-hidden", "true"); el.appendChild(s);
      });
    });
    $$("[data-v-words]").forEach(function (el) {
      if (el.getAttribute("data-v-split")) return; el.setAttribute("data-v-split", "1");
      var t = el.textContent.trim(), t0 = el.getAttribute("data-v-words"); el.setAttribute("aria-label", t); el.textContent = "";
      if (t0) el.style.setProperty("--t0", t0 + "s");
      t.split(/\s+/).forEach(function (w, i) {
        var o = D.createElement("span"); o.className = "v-wd"; o.setAttribute("aria-hidden", "true");
        var s = D.createElement("span"); s.style.setProperty("--c", i); s.textContent = w; o.appendChild(s);
        el.appendChild(o); el.appendChild(D.createTextNode(" "));
      });
    });
  }

  /* ---------- 5. появление при прокрутке ---------- */
  var io = null;
  function reveal() {
    var els = $$(".v-rv:not(.in),.v-curtain:not(.in)");
    if (!("IntersectionObserver" in W)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -6% 0px", threshold: .08 });
    els.forEach(function (e) { io.observe(e); });
    // "Линия": карточка в середине экрана показывает цвет
    if (H.getAttribute("data-tema") === "liniya" && W.matchMedia && !matchMedia("(hover:hover)").matches) {
      var lo = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("lit", e.isIntersecting); }); }, { rootMargin: "-38% 0px -38% 0px" });
      $$(".v-card").forEach(function (c) { lo.observe(c); });
    }
  }
  V.reveal = reveal;

  /* ---------- 6. шапка и фон по прокрутке ---------- */
  function scrollFx() {
    var head = $(".v-head[data-v-fade]"), calm = $(".v-fon .v-calm"), t = 0;
    if (!head && !calm) return;
    var upd = function () {
      t = 0; var y = W.scrollY || H.scrollTop;
      if (head) head.style.setProperty("--hd", Math.min(1, y / 220).toFixed(3));
      if (calm) calm.style.opacity = (Math.min(1, y / (innerHeight * .45)) * .62).toFixed(3);
    };
    W.addEventListener("scroll", function () { if (!t) t = requestAnimationFrame(upd); }, { passive: true });
    upd();
  }

  /* ---------- 7. меню ---------- */
  function menus() {
    $$(".v-menu").forEach(function (menu) {
      if (!menu.id) menu.id = "vMenu" + Math.random().toString(36).slice(2, 6);
      menu.setAttribute("role", "dialog"); menu.setAttribute("aria-modal", "true"); menu.inert = true;
      var shade = D.createElement("div"); shade.className = "v-mshade"; shade.setAttribute("aria-hidden", "true"); menu.parentNode.insertBefore(shade, menu);
      $$(".v-close", menu).forEach(function (b) { if (!b.innerHTML.trim()) b.innerHTML = V.svg.close; if (!b.getAttribute("aria-label")) b.setAttribute("aria-label", "Закрыть меню"); });
      $$(".v-mnav>*", menu).forEach(function (a, i) { a.style.setProperty("--i", i); });
      var mc = $$(".v-mc", menu); mc.forEach(function (a, i) { a.style.setProperty("--i", i); });
      var side = $(".v-mside", menu); if (side) side.style.setProperty("--n", mc.length || 1);
      var openers = $$('[data-v-menu="' + menu.id + '"],[data-v-menu=""]'), from = null;
      function open() {
        from = D.activeElement; menu.inert = false; menu.classList.add("on"); H.classList.add("v-mopen");
        openers.forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
        setTimeout(function () { var c = $(".v-close", menu); if (c) c.focus({ preventScroll: true }); }, 60);
      }
      function close() {
        if (!menu.classList.contains("on")) return;
        menu.classList.remove("on"); menu.inert = true; H.classList.remove("v-mopen");
        openers.forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
        if (from && from.focus) from.focus({ preventScroll: true });
      }
      openers.forEach(function (b) { b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", menu.id); b.addEventListener("click", open); });
      $$(".v-close", menu).forEach(function (b) { b.addEventListener("click", close); });
      shade.addEventListener("click", close);
      // пункт меню: сначала закрыть, через 0.38 с перейти - движения не накладываются
      $$(".v-mnav a[href^='#']", menu).forEach(function (a) {
        a.addEventListener("click", function (e) {
          var id = a.getAttribute("href"); if (id.length < 2) return; e.preventDefault(); close();
          setTimeout(function () { var t = $(id); if (t) t.scrollIntoView({ behavior: mqR.matches ? "auto" : "smooth" }); }, 380);
        });
      });
      D.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
      menu._open = open; menu._close = close;
    });
    V.menu = { open: function (id) { var m = id ? $("#" + id) : $(".v-menu"); if (m) m._open(); }, close: function () { $$(".v-menu").forEach(function (m) { m._close(); }); } };
  }

  /* ---------- 8. видео-фон ---------- */
  var enterAt = 0; // когда закончится анимация входа (видео не стартует раньше - декодер дёргал бы появление)
  function videoBg() {
    var layer = $(".v-fon"); if (!layer) return;
    var tall = innerHeight > innerWidth * 1.05, g = function (a) { return layer.getAttribute(a); };
    var src = tall ? (g("data-video-t") || g("data-video-w")) : (g("data-video-w") || g("data-video-t"));
    var kadr = tall ? (g("data-kadr-t") || g("data-kadr-w")) : (g("data-kadr-w") || g("data-kadr-t"));
    var foto = (g("data-foto") || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var bg = $(".v-kadr", layer);
    if (!bg) { bg = D.createElement("div"); bg.className = "v-kadr"; layer.insertBefore(bg, layer.firstChild); }
    if (!$(".v-veil", layer)) layer.insertAdjacentHTML("beforeend", '<i class="v-veil"></i><i class="v-calm"></i>');
    if (!src && foto.length > 1) { // нет видео - медленная смена фото
      foto.slice(0, 5).forEach(function (f, i) { var k = D.createElement("i"); k.className = "v-ks"; k.style.setProperty("--k", i); k.style.backgroundImage = 'url("' + f + '")'; bg.appendChild(k); });
      V.ready(function () { bg.classList.add("rdy"); });
      return;
    }
    kadr = kadr || foto[0];
    if (kadr) { bg.style.backgroundImage = 'url("' + kadr + '")'; bg.setAttribute("data-v-preload", ""); bg.setAttribute("data-bg", kadr); }
    var v = null, canPlay = false;
    V.ready(function () {
      bg.classList.add("rdy");
      if (!src || mqR.matches || cn.saveData) return; // только картинка
      setTimeout(function () {
        v = D.createElement("video");
        v.muted = v.defaultMuted = v.loop = v.playsInline = true;
        v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
        v.preload = "auto"; if (kadr) v.poster = kadr; v.src = src;
        v.addEventListener("playing", function () { layer.classList.add("vid"); }, { once: true });
        bg.appendChild(v);
        waitEnter(function () { canPlay = true; sync(); });
      }, 1600);
    });
    function sync() {
      if (!v || !canPlay) return;
      if (D.hidden || H.classList.contains("v-hold") || layer.classList.contains("v-pause")) { v.pause(); return; }
      var p = v.play();
      if (p && p.catch) p.catch(function () { // браузер мессенджера: запуск по первому касанию
        var f = function () { removeEventListener("touchend", f, true); removeEventListener("click", f, true); v.play().catch(function () {}); };
        addEventListener("touchend", f, true); addEventListener("click", f, true);
      });
    }
    D.addEventListener("visibilitychange", sync);
    W.addEventListener("v:enter", function () { setTimeout(sync, 50); });
    V.fon = { pause: function () { layer.classList.add("v-pause"); sync(); }, play: function () { layer.classList.remove("v-pause"); sync(); } };
  }
  function waitEnter(cb) {
    var check = function () {
      if (H.classList.contains("v-hold")) return setTimeout(check, 300);
      var wait = enterAt - performance.now(); if (wait > 0) return setTimeout(check, wait);
      cb();
    };
    check();
  }

  /* ---------- 9. тихий фон раздела (ленивый) ---------- */
  function quiet() {
    $$(".v-quiet[data-foto]").forEach(function (q) {
      var go = function () {
        var f = q.getAttribute("data-foto").split(",").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 3);
        if (f.length === 1) q.classList.add("v-one");
        f.forEach(function (src, i) { var k = D.createElement("i"); k.className = "v-ks"; k.style.setProperty("--k", i); k.style.backgroundImage = 'url("' + src + '")'; q.insertBefore(k, q.firstChild); });
        q.insertAdjacentHTML("beforeend", '<i class="v-glow"></i>');
      };
      if (!("IntersectionObserver" in W)) return go();
      var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); go(); } }, { rootMargin: "60% 0px" });
      o.observe(q);
    });
  }

  /* ---------- 10. цифры дорастают ---------- */
  function fmt(n, dec) { return n.toFixed(dec).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function counts() {
    var els = $$("[data-v-count]"); if (!els.length) return;
    var run = function (el) {
      var to = parseFloat(el.getAttribute("data-v-count")) || 0, dec = +(el.getAttribute("data-dec") || 0), t0 = 0, dur = 1100;
      if (V.q() === 0 || mqR.matches) { el.textContent = fmt(to, dec); return; }
      (function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur); k = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * k, dec); if (k < 1) requestAnimationFrame(f); })(0);
    };
    if (!("IntersectionObserver" in W)) return els.forEach(run);
    var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); run(e.target); } }); }, { threshold: .4 });
    els.forEach(function (e) { e.textContent = fmt(0, +(e.getAttribute("data-dec") || 0)); o.observe(e); });
  }

  /* ---------- 11. окна, панели, нижняя панель, сегменты ---------- */
  function layers() {
    var stack = [];
    function open(el, from) {
      if (!el || el.classList.contains("on")) return;
      el._from = from || D.activeElement; el.classList.add("on"); el.inert = false; stack.push(el);
      if (!el.classList.contains("v-sheet")) H.classList.add("v-lock");
      var f = $("[data-v-close],button,a,input", el); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 80);
    }
    function close(el) {
      el = el || stack[stack.length - 1]; if (!el) return;
      if (el.classList.contains("v-sheet")) { el.classList.remove("on"); return; }
      el.classList.remove("on"); el.inert = true; stack = stack.filter(function (x) { return x !== el; });
      if (!stack.length) H.classList.remove("v-lock");
      if (el._from && el._from.focus) el._from.focus({ preventScroll: true });
    }
    $$(".v-modal,.v-panel").forEach(function (m) { m.inert = true; m.addEventListener("click", function (e) { if (e.target === m && m.classList.contains("v-modal")) close(m); }); });
    D.addEventListener("click", function (e) {
      var o = e.target.closest && e.target.closest("[data-v-open]");
      if (o) { e.preventDefault(); open($(o.getAttribute("data-v-open")), o); return; }
      var c = e.target.closest && e.target.closest("[data-v-close]");
      if (c) { e.preventDefault(); close(c.closest(".v-modal,.v-panel,.v-sheet")); return; }
      var g = e.target.closest && e.target.closest(".v-grip");
      if (g) { var sh = g.closest(".v-sheet"); sh.classList.toggle("on"); g.setAttribute("aria-expanded", sh.classList.contains("on")); }
    });
    D.addEventListener("keydown", function (e) { if (e.key === "Escape" && stack.length) close(); });
    V.open = function (sel) { open(typeof sel === "string" ? $(sel) : sel); };
    V.close = function (sel) { close(typeof sel === "string" ? $(sel) : sel); };
    $$(".v-seg").forEach(function (s) {
      s.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        $$("button", s).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        s.dispatchEvent(new CustomEvent("v:seg", { detail: b.value || b.textContent, bubbles: true }));
      });
    });
  }
  var lockCss = D.createElement("style"); lockCss.textContent = "html.v-lock{overflow:hidden}"; D.head.appendChild(lockCss);

  /* ---------- 12. подсказка ---------- */
  var toastEl = null, toastT = 0;
  V.toast = function (msg, ms) {
    if (!toastEl) { toastEl = D.createElement("div"); toastEl.className = "v-toast"; toastEl.setAttribute("role", "status"); D.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.offsetWidth; toastEl.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, ms || 2600);
  };

  /* ---------- 13. загрузка-кольца ---------- */
  var LD = null, LD_T0 = 0, LD_CYC = 2200;
  V.rings = {
    on: function (text) {
      if (LD) return;
      var R = [[9, .30, 200], [17, .34, 190], [25, .36, 180], [33, .38, 170], [41, .40, 160]], h = "";
      R.forEach(function (r, i) {
        var c = 2 * Math.PI * r[0];
        h += '<svg viewBox="-46 -46 92 92" aria-hidden="true" style="animation-delay:' + (i * .14).toFixed(2) + 's"><circle r="' + r[0] + '" stroke-dasharray="' + (c * r[1]).toFixed(1) + " " + c.toFixed(1) +
          '" transform="rotate(' + r[2] + ')" style="stroke-opacity:' + (1 - i * .1).toFixed(2) + '"/></svg>';
      });
      LD = D.createElement("div"); LD.className = "v-rings"; LD.setAttribute("role", "status"); LD.setAttribute("aria-label", text || "Загрузка");
      LD.innerHTML = '<div class="rg">' + h + '</div><div class="cap">' + (text || "Загрузка") + "</div>";
      (D.body || H).appendChild(LD); LD_T0 = performance.now();
    },
    // гаснет не раньше одного круга и в момент, когда дуги снова собрались
    off: function (cb) {
      if (!LD) { if (cb) cb(); return; }
      var el = LD; LD = null;
      var t = performance.now() - LD_T0, mid = 280;
      var wait = mqR.matches ? Math.max(0, 800 - t) : Math.max(1, Math.ceil((t - mid + 150) / LD_CYC)) * LD_CYC + mid - 150 - t;
      setTimeout(function () { el.classList.add("out"); if (cb) cb(); setTimeout(function () { el.remove(); }, 760); }, Math.max(0, wait));
    }
  };

  /* ---------- 14. заставка ---------- */
  var ORN = '<path d="M3 44 C2 28 8 15 22 9 C34 4 52 6 76 3"/><path d="M8 31 C9 22 15 17 22 17.5 C28 18 30 23.5 26.5 26.5 C23.5 29 19 27.5 19.6 24 C20 22 22 21 23.6 22 M30 12 C38 10 46 10.5 54 9.5"/>';
  function stars(n, sz, rmax, amax) {
    var c = "";
    for (var i = 0; i < n; i++) c += '<circle cx="' + (Math.random() * sz).toFixed(0) + '" cy="' + (Math.random() * sz).toFixed(0) + '" r="' + (.4 + Math.random() * rmax).toFixed(2) + '" fill-opacity="' + (.25 + Math.random() * amax).toFixed(2) + '"/>';
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" fill="#fff">' + c + "</svg>") + '")';
  }
  function zastavka() {
    var zs = $(".v-zs"); if (!zs) return false;
    var once = zs.hasAttribute("data-once"), key = "v-zs:" + location.pathname;
    try { if (once && sessionStorage.getItem(key)) { zs.remove(); return false; } } catch (e) {}
    H.classList.add("v-hold");
    if (!$(".v-space", zs)) zs.insertAdjacentHTML("afterbegin", '<div class="v-space" aria-hidden="true"><i class="neb"></i><i class="s1"></i><i class="s2"></i></div>');
    var sp = $(".v-space", zs);
    sp.children[1].style.cssText = "background-image:" + stars(70, 700, .6, .5) + ";background-size:700px 700px";
    sp.children[2].style.cssText = "background-image:" + stars(16, 900, 1.1, .7) + ";background-size:900px 900px";
    var eb = $(".v-enter", zs);
    if (eb && !$(".v-orn", eb)) eb.insertAdjacentHTML("beforeend", '<span class="v-orn" aria-hidden="true">' + ["c1", "c4"].map(function (c) {
      return '<span class="c ' + c + '"><span class="m"><span class="i"><svg viewBox="0 0 78 46">' + ORN + "</svg></span></span></span>";
    }).join("") + "</span>");
    var go = function () {
      zs.classList.add("zs-vis");
      var start = function () { zs.classList.add("zs-go"); measure(3000); setTimeout(function () { zs.classList.add("zs-done"); }, 4800); };
      if (W.requestIdleCallback) requestIdleCallback(start, { timeout: 700 }); else setTimeout(start, 120);
    };
    var enter = function () {
      if (zs.classList.contains("open")) return;
      zs.classList.add("open"); H.classList.remove("v-hold");
      enterAt = performance.now() + (V.q() === 0 || mqR.matches ? 600 : 3600);
      try { if (once) sessionStorage.setItem(key, "1"); } catch (e) {}
      fire("v:enter");
      setTimeout(function () { zs.style.display = "none"; }, mqR.matches ? 50 : 1500);
    };
    if (eb) { eb.addEventListener("click", enter); }
    D.addEventListener("keydown", function (e) { if (e.key === "Enter" && !zs.classList.contains("open") && zs.classList.contains("zs-go")) enter(); });
    V.ready(function () { if (V._ringsWait) W.addEventListener("v:rings-off", go, { once: true }); else go(); });
    V.enter = enter;
    return true;
  }

  /* ---------- 15. просмотр фото на весь экран ---------- */
  function gallery() {
    $$("[data-v-gal]").forEach(function (g) {
      var cards = function () { return $$("[data-full]", g).filter(function (c) { return !c.hidden && !c.closest("[hidden]"); }); };
      var view = null, idx = 0, list = [];
      function build() {
        view = D.createElement("div"); view.className = "v-view"; view.setAttribute("role", "dialog"); view.setAttribute("aria-modal", "true"); view.inert = true;
        view.innerHTML = '<div class="v-view-top"><b class="v-h3"></b><button class="v-x" type="button" aria-label="Закрыть">' + V.svg.x + "</button></div>" +
          '<div class="v-view-ph"><img alt=""></div><div class="v-view-nav"><button class="v-ic" type="button" aria-label="Назад">' + V.svg.ic("left") + '</button><span class="v-count"></span><button class="v-ic" type="button" aria-label="Дальше">' + V.svg.ic("right") + "</button></div>";
        D.body.appendChild(view);
        var b = $$("button", view);
        b[0].onclick = hide; b[1].onclick = function () { show(idx - 1); }; b[2].onclick = function () { show(idx + 1); };
        var x0 = 0, y0 = 0;
        view.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
        view.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1)); }, { passive: true });
        D.addEventListener("keydown", function (e) { if (!view.classList.contains("on")) return; if (e.key === "Escape") hide(); if (e.key === "ArrowRight") show(idx + 1); if (e.key === "ArrowLeft") show(idx - 1); });
      }
      function show(i) {
        idx = (i + list.length) % list.length; var c = list[idx], img = $("img", view);
        img.style.opacity = 0;
        var im = new Image(); im.onload = im.onerror = function () { img.src = im.src; img.alt = c.getAttribute("data-title") || ""; img.style.transition = "opacity .5s"; img.style.opacity = 1; };
        im.src = c.getAttribute("data-full");
        $(".v-h3", view).textContent = c.getAttribute("data-title") || "";
        $(".v-count", view).textContent = (idx + 1) + " / " + list.length;
      }
      function hide() { view.classList.remove("on"); view.inert = true; H.classList.remove("v-lock"); if (view._from) view._from.focus({ preventScroll: true }); g.dispatchEvent(new CustomEvent("v:gal-close", { bubbles: true })); }
      g.addEventListener("click", function (e) {
        var c = e.target.closest("[data-full]"); if (!c || !g.contains(c)) return; e.preventDefault();
        if (!view) build(); list = cards(); view._from = c; view.inert = false; view.classList.add("on"); H.classList.add("v-lock"); show(list.indexOf(c));
        g.dispatchEvent(new CustomEvent("v:gal-open", { detail: { index: idx, view: view }, bubbles: true }));
      });
    });
  }

  /* ---------- запуск ---------- */
  function init() {
    if (H.hasAttribute("data-v-rings")) { // кольца на время загрузки: <html data-v-rings="Загружаю фото">
      V._ringsWait = true; V.rings.on(H.getAttribute("data-v-rings") || "Загрузка"); H.classList.add("v-hold");
    }
    sprite(); split(); menus(); layers(); videoBg(); quiet(); scrollFx(); counts(); gallery();
    var hasZs = zastavka();
    if (!hasZs) enterAt = performance.now() + (V.q() === 0 || mqR.matches ? 600 : 4000);
    D.addEventListener("visibilitychange", function () { H.classList.toggle("v-hidden", D.hidden); });
    if (V._ringsWait) V.ready(function () { V.rings.off(function () { if (!hasZs) { H.classList.remove("v-hold"); enterAt = performance.now() + (V.q() === 0 || mqR.matches ? 600 : 4000); } fire("v:rings-off"); }); });
    var started = false, startReady = function () { if (started) return; started = true; setReady(); reveal(); if (!hasZs) measure(3000); };
    if (H.classList.contains("v-wait")) whenLoaded(startReady); else startReady();
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", init); else init();
})();
