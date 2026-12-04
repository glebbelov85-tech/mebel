/* Мастерская закрытой витрины (Краснодар).
   - "О мастере": название, имя, чем занимается, город, опыт, текст о себе, контакты, знак (логотип).
   - "Лента": новая работа или новые фото/видео к готовой работе. Водяной знак впечатывается сам:
       фото - на холсте (canvas), видео - кадр за кадром на холсте с записью MediaRecorder (идёт столько же, сколько
       длится ролик; звук сохраняется). Оригиналы фото храним, чтобы при смене знака пересобрать их.
   - "Водяной знак": что ставить (знак, надпись или оба), где (9 мест или узор по всему фото), размер, прозрачность, цвет.
   - Готовые работы: поправить название и рассказ, перенести в другую комнату, добавить фото, удалить фото,
       поставить на фото точки-детали с подписями, скрыть с сайта (и вернуть) или удалить работу.
   - "Комнаты": свои комнаты (гараж, подвал, мансарда) и удаление ненужных - работы при этом переносятся.
   - "Шрифты": пары шрифтов для титульной страницы и для карточек работ (список - vitrina/dizajn2/shrifty.js).
   - "Цены": цены для быстрого расчёта клиента (krasnodar/raschet/; формулы и список - vitrina/kalk/kalk-ceny.js),
       в правках поле kalk; показывать ли расчёт клиентам; живые примеры, как посчитается.
   - Голос: у текстовых полей "Надиктовать" (Web Speech API, где браузер умеет) и "Вставить" (текст из буфера -
       например, продиктованный в другой программе).
   - "Опубликовать": если Александр включил публикацию (publik.js) и мастер ввёл код мастера - правки уходят на сайт
       сами, одним коммитом в репозиторий (enc/m.bin + новые зашифрованные файлы). Иначе - ZIP-пакет pravki.json + foto/*:
       его кладут в /mnt/project-files/vitrina-vk/, site/tools/zashifrovat-krasnodar.js сам подмешивает правки.
   Черновик живёт в этом браузере: тексты - localStorage "kr-ms", файлы - IndexedDB "kr-ms". */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var D = window.VITRINA || {}, M0 = D.master || {}, K0 = D.kontakty || {};
  var KEY = "kr-ms";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(t, ms) { var e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, ms || 2600); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function plural(n, f) { n = Math.abs(n) % 100; var d = n % 10; return n > 10 && n < 20 ? f[2] : d === 1 ? f[0] : d >= 2 && d <= 4 ? f[1] : f[2]; }
  var IC_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ---------- черновик ----------
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  S = S || {};
  S.master = S.master || {}; S.kontakty = S.kontakty || {};
  // знак: опубликованный (m.bin, window.KR_SLOJ.znak) главнее черновика, пока мастер не тронул знак на этом устройстве (S.znakEd)
  var ZN0 = { chto: "oba", pos: "np", razmer: 11, prozr: 70, cvet: "#ffffff", tekst: M0.znak || M0.imya || "" };
  var ZPUB = (window.KR_SLOJ && window.KR_SLOJ.znak) || null;
  S.znak = Object.assign({}, ZN0, S.znakEd || !ZPUB ? S.znak || {} : ZPUB);
  if (!/^(uzor|[vcn][lcp])$/.test(S.znak.pos)) S.znak.pos = "np";
  S.novye = S.novye || []; S.k = S.k || []; // k - добавки к готовым работам: [{ rabota, media: [...] }]
  // у работ ещё: komnata (перенос), udalit: [ссылки фото], udalitV: [видео: "@id" файла или ссылка], udalitW (удалить работу), tochki: { ссылка или "m:<id>": [точки] }
  // в media: фото и видео-файлы со знаком, а также видео ссылкой { tip: "ssylka", ssylka, site } (ВК, YouTube, Rutube)
  // комнаты: novye [{ id, nazvanie, hint, posle }], udalit [{ id, kuda, nazvanie }], vernut [id]; шрифты: shrift { titul, kartochki }
  S.komn = S.komn || {}; S.komn.novye = S.komn.novye || []; S.komn.udalit = S.komn.udalit || []; S.komn.vernut = S.komn.vernut || [];
  // порядок комнат в доме: poryadok [id сверху вниз]; титульные фото комнат: titul { id комнаты: ссылка фото "@id" или "" - первое фото }
  if (S.poryadok && !Array.isArray(S.poryadok)) delete S.poryadok;
  if (S.titul && typeof S.titul !== "object") delete S.titul;
  var saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Браузеру не хватило памяти - скачайте пакет"); } counts(); }, 250); }

  // ---------- IndexedDB для файлов ----------
  var DBP = null;
  function db() {
    if (DBP) return DBP;
    DBP = new Promise(function (ok, no) { var r = indexedDB.open(KEY, 1); r.onupgradeneeded = function () { r.result.createObjectStore("f"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; });
    return DBP;
  }
  function put(id, blob) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction("f", "readwrite"); t.objectStore("f").put(blob, id); t.oncomplete = function () { ok(); }; t.onerror = function () { no(t.error); }; }); }); }
  function get(id) { return db().then(function (d) { return new Promise(function (ok) { var q = d.transaction("f").objectStore("f").get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }); }
  function del(id) { return db().then(function (d) { d.transaction("f", "readwrite").objectStore("f").delete(id); }).catch(function () {}); }
  var URLS = {};
  function blobUrl(id) { if (URLS[id]) return Promise.resolve(URLS[id]); return get(id).then(function (b) { if (!b) return ""; URLS[id] = URL.createObjectURL(b); return URLS[id]; }); }

  // ---------- знак мастера (svg) ----------
  var LOGO_SVG = ""; // текст svg с currentColor
  function cleanSvg(t) { return String(t || "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<\?xml[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<!--[\s\S]*?-->/gi, "").replace(/<(metadata|title|desc|foreignObject)[\s\S]*?<\/\1>/gi, "").replace(/(href\s*=\s*["'])\s*javascript:[^"']*/gi, "$1#").replace(/\son\w+\s*=\s*(["']).*?\1/gi, ""); }
  function loadLogo() {
    var p = S.logo ? get("logo").then(function (b) { return b ? b.text() : ""; }) :
      M0.logo ? fetch(M0.logo).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }) : Promise.resolve("");
    return p.then(function (t) {
      LOGO_SVG = /<svg[\s>]/i.test(t) ? cleanSvg(t) : "";
      if (!LOGO_SVG && S.logo) return get("logo").then(function (b) { if (b) LOGO_RASTER = b; });
    }).then(function () { logoImgP = null; drawTop(); });
  }
  var LOGO_RASTER = null, logoImgP = null;
  function drawTop() {
    var i = $("logoTop");
    $("nmTop").textContent = val("master", "imya") || "Мастерская";
    if (LOGO_SVG) { i.innerHTML = LOGO_SVG; i.hidden = false; } else i.hidden = true;
  }
  // знак для холста: svg перекрашиваем в выбранный цвет и задаём размер (без него некоторые браузеры не рисуют)
  function logoImg() {
    if (logoImgP) return logoImgP;
    logoImgP = new Promise(function (ok) {
      var src;
      if (LOGO_SVG) {
        var t = LOGO_SVG.replace(/currentColor/g, S.znak.cvet);
        if (!/<svg[^>]*\swidth=/i.test(t)) t = t.replace(/<svg/i, '<svg width="512" height="512"');
        if (!/xmlns=/.test(t)) t = t.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
        src = URL.createObjectURL(new Blob([t], { type: "image/svg+xml" }));
      } else if (LOGO_RASTER) src = URL.createObjectURL(LOGO_RASTER);
      else return ok(null);
      var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src;
    });
    return logoImgP;
  }

  // ---------- водяной знак на холсте ----------
  // Один и тот же рисунок для фото, видео и предпросмотра. Размер - доля короткой стороны кадра.
  function drawWM(ctx, W, H, Z, logo) {
    var base = Math.min(W, H), h = Math.max(14, base * Z.razmer / 100), m = base * .035;
    var txt = Z.chto !== "logo" ? String(Z.tekst || "").trim() : "", useLogo = Z.chto !== "tekst" && logo;
    if (!txt && !useLogo) return;
    var fs = h * (useLogo ? .36 : .5), gap = useLogo && txt ? h * .28 : 0;
    ctx.save();
    ctx.font = "400 " + fs + "px Playfair, Georgia, serif";
    var tw = txt ? ctx.measureText(txt).width : 0, lw = useLogo ? h : 0, bw = lw + gap + tw, bh = Math.max(lw ? h : 0, fs * 1.2);
    ctx.globalAlpha = Z.prozr / 100;
    ctx.fillStyle = Z.cvet; ctx.textBaseline = "middle";
    var dark = Z.cvet.toLowerCase() === "#ffffff";
    ctx.shadowColor = dark ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.3)"; ctx.shadowBlur = h * .08;
    function one(x, y) { if (useLogo) ctx.drawImage(logo, x, y + (bh - h) / 2, h, h); if (txt) ctx.fillText(txt, x + lw + gap, y + bh / 2); }
    if (Z.pos === "uzor") {
      ctx.globalAlpha = Z.prozr / 100 * .55;
      ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 7.5);
      var sx = bw + h * 2.2, sy = bh + h * 2.4, R = Math.hypot(W, H) / 2 + sx;
      for (var y = -R, row = 0; y < R; y += sy, row++) for (var x = -R + (row % 2 ? sx / 2 : 0); x < R; x += sx) one(x - bw / 2, y - bh / 2);
    } else {
      var px = Z.pos.charAt(1), py = Z.pos.charAt(0); // pos: "vl" "vc" "vp" / "cl" ... / "nl" "nc" "np" (верх/центр/низ, лево/центр/право)
      var x0 = px === "l" ? m : px === "c" ? (W - bw) / 2 : W - m - bw;
      var y0 = py === "v" ? m : py === "c" ? (H - bh) / 2 : H - m - bh;
      one(x0, y0);
    }
    ctx.restore();
  }
  function fontsReady() { return document.fonts && document.fonts.load ? document.fonts.load('400 40px Playfair').catch(function () {}) : Promise.resolve(); }

  // ---------- фото ----------
  function loadBitmap(blob) {
    if (window.createImageBitmap) return createImageBitmap(blob).catch(function () { return viaImg(blob); });
    return viaImg(blob);
  }
  function viaImg(blob) { return new Promise(function (ok, no) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error("Не получилось открыть фото (формат HEIC открывается не во всех браузерах - снимите в JPEG или пришлите с телефона)")); }; im.src = u; }); }
  function toBlob(c, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error("Не получилось сохранить фото")); }, "image/jpeg", q); }); }
  function fit(w, h, max) { var k = Math.min(1, max / Math.max(w, h)); return { w: Math.round(w * k), h: Math.round(h * k) }; }
  function renderPhoto(orig) {
    return Promise.all([loadBitmap(orig), logoImg(), fontsReady()]).then(function (a) {
      var bm = a[0], s = fit(bm.width, bm.height, 1600), c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
      var x = c.getContext("2d"); x.drawImage(bm, 0, 0, s.w, s.h); drawWM(x, s.w, s.h, S.znak, a[1]);
      return toBlob(c, .86).then(function (b) { return { blob: b, w: s.w, h: s.h }; });
    });
  }
  function addPhoto(file, list, card) {
    var it = { id: uid(), tip: "foto", ext: "jpg", st: "work" }; list.push(it); drawMedia(card, list);
    // оригинал уменьшаем до 2000 px (без знака) - из него пересобираем, если мастер поменяет знак
    return loadBitmap(file).then(function (bm) {
      var s = fit(bm.width, bm.height, 2000), c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
      c.getContext("2d").drawImage(bm, 0, 0, s.w, s.h);
      return toBlob(c, .9);
    }).then(function (o) { return put("o:" + it.id, o).then(function () { return renderPhoto(o); }); })
      .then(function (r) { return put("m:" + it.id, r.blob).then(function () { it.st = "ok"; it.w = r.w; it.h = r.h; it.znak = sig(); }); })
      .catch(function (e) { it.st = "err"; it.err = e.message || String(e); })
      .then(function () { save(); drawMedia(card, list); });
  }
  function sig() { var z = S.znak; return [z.chto, z.pos, z.razmer, z.prozr, z.cvet, z.tekst, S.logoV || 0].join("|"); }

  // ---------- видео: знак кадр за кадром ----------
  var REC = null; // идущая запись (для кнопки "Остановить")
  function recMime() {
    if (!window.MediaRecorder) return "";
    var L = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    for (var i = 0; i < L.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(L[i])) return L[i];
    return "";
  }
  function videoOk() { var c = document.createElement("canvas"); return !!(c.captureStream && recMime()); }
  // Размер сайта (2026-11-29, решение Александра): видео на сайт файлом - только короткие ролики до 30 секунд (VID_SEK, 30 с с 2026-11-30),
  // со знаком до 1280 px и ~2,3 Мбит/с - не больше 8-9 МБ. Всё длиннее мастер выкладывает в ВК, YouTube или Rutube и добавляет
  // ссылкой (vidLink ниже) - на сайте ролик открывается во встроенном плеере, место на GitHub не тратится.
  // Больше VID_MAX файл не публикуется (старый черновик с длинным роликом - подсказка про ссылку).
  var VID_SEK = { rabota: 30, otzyv: 30 }, VID_MAX = 12;
  function addVideo(file, list, card, kind) {
    var maxS = VID_SEK[kind] || VID_SEK.rabota;
    if (!videoOk()) { toast("Этот браузер не умеет записывать видео со знаком. Откройте Мастерскую в Chrome или Safari 15+", 5000); return Promise.resolve(); }
    var it = { id: uid(), tip: "video", st: "work", p: 0 }; list.push(it); drawMedia(card, list);
    var v = document.createElement("video"), src = URL.createObjectURL(file);
    v.src = src; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto"; v.crossOrigin = "anonymous";
    var busy = $("busy"), stop = false, actx = null;
    function fin(e) {
      busy.hidden = true; REC = null;
      try { v.pause(); } catch (x) {}
      if (actx) try { actx.close(); } catch (x) {}
      URL.revokeObjectURL(src);
      if (e) { it.st = "err"; it.err = e.message || String(e); }
      save(); drawMedia(card, list);
    }
    return new Promise(function (done) {
      v.onerror = function () { fin(new Error("Не получилось открыть видео: формат не поддерживается этим браузером")); done(); };
      v.onloadedmetadata = function () {
        var dur = v.duration;
        if (!isFinite(dur) || dur <= 0) dur = 0;
        if (dur > maxS + 0.5) { fin(new Error("Ролик " + Math.round(dur) + " с - файлом можно до " + maxS + " с. Выложите его в ВК, YouTube или Rutube и добавьте ссылкой")); done(); toast("Длинное видео: выложите его в ВК, YouTube или Rutube и нажмите «Ссылка на видео»", 6000); return; }
        Promise.all([logoImg(), fontsReady()]).then(function (a) {
          var s = fit(v.videoWidth, v.videoHeight, 1280), c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
          var x = c.getContext("2d"), logo = a[0], mime = recMime();
          var stream = c.captureStream(30), tracks = stream.getVideoTracks().slice();
          // звук ролика - через Web Audio в запись (в динамики не идёт)
          try {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (AC) { actx = new AC(); var srcN = actx.createMediaElementSource(v), dst = actx.createMediaStreamDestination(); srcN.connect(dst); tracks = tracks.concat(dst.stream.getAudioTracks()); }
          } catch (e) { v.muted = true; }
          var rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 2.2e6, audioBitsPerSecond: 96000 });
          var parts = [];
          rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
          rec.onstop = function () {
            if (stop) { fin(new Error("Остановлено")); list.splice(list.indexOf(it), 1); drawMedia(card, list); done(); return; }
            var type = (mime.split(";")[0]) || "video/webm", blob = new Blob(parts, { type: type });
            it.ext = /mp4/.test(type) ? "mp4" : "webm"; it.w = s.w; it.h = s.h; it.dur = Math.round(dur);
            put("m:" + it.id, blob).then(function () { return put("k:" + it.id, kadr || new Blob()); }).then(function () { it.st = "ok"; it.znak = sig(); it.size = blob.size; fin(); done(); })
              .catch(function (e) { fin(e); done(); });
          };
          var kadr = null, kadrT = Math.min(1, dur / 3);
          function paint() {
            x.drawImage(v, 0, 0, s.w, s.h); drawWM(x, s.w, s.h, S.znak, logo);
            if (!kadr && v.currentTime >= kadrT) { kadr = "wait"; c.toBlob(function (b) { kadr = b; }, "image/jpeg", .82); }
            var p = dur ? Math.min(1, v.currentTime / dur) : 0; it.p = p; $("busyP").style.width = (p * 100).toFixed(1) + "%";
            $("busyS").textContent = "Знак впечатывается в каждый кадр, это занимает столько же, сколько длится ролик (" + Math.round(dur) + " с). Не сворачивайте страницу и не гасите экран.";
          }
          var useRVFC = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
          function loop() { if (v.ended || stop) return; paint(); if (useRVFC) v.requestVideoFrameCallback(loop); else requestAnimationFrame(loop); }
          v.onended = function () { paint(); setTimeout(function () { if (rec.state !== "inactive") rec.stop(); }, 120); };
          REC = { stop: function () { stop = true; try { v.pause(); } catch (e) {} if (rec.state !== "inactive") rec.stop(); } };
          $("busyT").textContent = "Видео со знаком"; $("busyP").style.width = "0"; busy.hidden = false;
          rec.start(1000);
          var pl = v.play();
          if (pl && pl.then) pl.then(loop).catch(function (e) { REC.stop(); fin(new Error("Браузер не дал проиграть ролик: " + (e.message || e))); done(); });
          else loop();
        }).catch(function (e) { fin(e); done(); });
      };
    });
  }
  $("busyX").onclick = function () { if (REC) REC.stop(); };

  // ---------- видео ссылкой (2026-11-29) ----------
  // [razbor-ssylki] Разбор ссылки на видео - ОДИНАКОВЫЙ текст в vitrina/puteshestvie/puteshestvie.js и krasnodar/masterskaya/masterskaya.js
  // (проверяет site/tools/test-video-ssylki.js). Ищет в тексте первую ссылку на ролик: ВК (vk.com, vk.ru, m.vk.*, vkvideo.ru, клипы,
  // ссылки с ?z=video..., video_ext.php), YouTube (youtu.be, shorts, m.youtube), Rutube (и закрытые /private/...?p=), Одноклассники.
  // Ссылка может идти вместе с текстом из «Поделиться». Пост ВК (wall-...) без видео в адресе - post:true: встроить его нельзя,
  // на сайте он открывается в ВК. Ответ: { url, site, src (адрес встроенного плеера), vert (вертикальный), thumb (превью), post }.
  function razborSsylki(t) {
    var s = String(t || ""), re = /(?:https?:\/\/)?(?:[\w-]+\.)*(?:vk\.com|vk\.ru|vkvideo\.ru|vk\.video|youtube\.com|youtube-nocookie\.com|youtu\.be|rutube\.ru|ok\.ru|vk\.cc)\/[^\s<>"'«»]*/gi, m;
    while ((m = re.exec(s))) {
      var u = m[0].replace(/[).,;:!?»]+$/, ""); if (!/^https?:/i.test(u)) u = "https://" + u;
      var d = u; try { d = decodeURIComponent(u); } catch (e) { /* битая %-последовательность - разбираем как есть */ }
      var h = (/^https?:\/\/([^\/?#]+)/i.exec(u) || [])[1].toLowerCase(), r = null, k;
      if (/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(h)) {
        if ((k = /(?:youtube(?:-nocookie)?\.com\/(shorts\/|watch\?(?:.*&)?v=|embed\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/.exec(d)))
          r = { site: "YouTube", src: "https://www.youtube-nocookie.com/embed/" + k[2] + "?autoplay=1&playsinline=1&rel=0", vert: k[1] === "shorts/", thumb: "https://i.ytimg.com/vi/" + k[2] + "/hqdefault.jpg" };
      } else if (/(^|\.)rutube\.ru$/.test(h)) {
        if ((k = /rutube\.ru\/(video|shorts|play\/embed)\/(?:private\/)?(\w{10,})\/?(?:\?(?:[^#]*&)?p=([\w-]+))?/.exec(d)))
          r = { site: "Rutube", src: "https://rutube.ru/play/embed/" + k[2] + "?autoplay=1" + (k[3] ? "&p=" + k[3] : ""), vert: k[1] === "shorts" };
      } else if (/(^|\.)ok\.ru$/.test(h)) {
        if ((k = /ok\.ru\/(?:video|videoembed|live)\/(\d+)/.exec(d))) r = { site: "Одноклассники", src: "https://ok.ru/videoembed/" + k[1] + "?autoplay=1" };
      } else if (h !== "vk.cc" && !/\.vk\.cc$/.test(h)) {
        // ВК: сначала видео (в т.ч. открытое поверх поста: ...?w=wall-1_2&z=video-1_3), потом пост
        if ((k = /video_ext\.php\?([^#\s]+)/.exec(u))) r = { site: "ВК", src: "https://vk.com/video_ext.php?" + k[1] };
        else if ((k = /(?:^|[\/=?&#])(video|clip)(-?\d+)_(\d+)/.exec(d.replace(/^https?:\/\/[^\/]+/, "")))) {
          var ls = /[?&]list=(ln-\w+)/.exec(d);
          r = { site: "ВК", src: "https://vk.com/video_ext.php?oid=" + k[2] + "&id=" + k[3] + (ls ? "&list=" + ls[1] : "") + "&hd=2&autoplay=1", vert: k[1] === "clip" };
        } else if ((k = /(?:^|[\/=?&#])wall(-?\d+)_(\d+)/.exec(d.replace(/^https?:\/\/[^\/]+/, ""))))
          r = { site: "ВК", post: true, url: "https://vk.com/wall" + k[1] + "_" + k[2] };
      }
      if (r) { if (!r.url) r.url = u; return r; }
    }
    return null;
  }
  function vidLink(t) { return razborSsylki(t); }
  var LNK_TIP = "В приложении ВК, YouTube или Rutube откройте само видео - «Поделиться» - «Копировать ссылку» - и вставьте сюда. Подойдёт и ссылка на пост ВК.";
  // подсказка под полем ссылки: что нашли и что делать дальше (add - название кнопки добавления)
  function lnkMsg(t, l, add) {
    if (!t) return LNK_TIP;
    if (l && l.post) return "Это ссылка на пост ВК - так тоже можно: на сайте видео откроется в ВК. Чтобы оно играло прямо на сайте, в посте нажмите на само видео - «Поделиться» - «Копировать ссылку». Или просто нажмите «" + add + "».";
    if (l) return "Видео " + l.site + " - нажмите «" + add + "»";
    if (/vk\.cc\//i.test(t)) return "Это короткая ссылка vk.cc - сайт не может её открыть. Откройте видео в приложении ВК - «Поделиться» - «Копировать ссылку».";
    return "Не нашли здесь ссылку на видео ВК, YouTube или Rutube. Откройте само видео - «Поделиться» - «Копировать ссылку» - и вставьте сюда.";
  }
  // в поле - только сама ссылка (если вставили вместе с текстом из «Поделиться»)
  function lnkClean(inp, l) { if (l && /\s/.test(inp.value.trim())) inp.value = l.url; }
  function lnkHTML() {
    return '<div class="f lnk" hidden><label>Ссылка на видео</label><div class="lnk-r"><input type="text" inputmode="url" autocapitalize="off" spellcheck="false" autocomplete="off" data-lnk placeholder="https://vk.com/video..."><button type="button" class="btn sm" data-lnkok>Добавить</button></div><small data-lnkst>' + LNK_TIP + "</small></div>";
  }
  // кнопка «Ссылка на видео» в карточке: поле, проверка на ходу, ссылка - в список медиа {tip: "ssylka", ssylka, site}
  function bindLnk(card, list, redraw) {
    var on = card.querySelector("[data-lnkon]"), box = card.querySelector(".lnk"); if (!on || !box) return;
    var inp = box.querySelector("[data-lnk]"), st = box.querySelector("[data-lnkst]"), ok = box.querySelector("[data-lnkok]");
    function chk() {
      var v = inp.value.trim(), l = v ? vidLink(v) : null;
      st.className = v ? (l ? "ok" : "bad") : "";
      st.textContent = lnkMsg(v, l, "Добавить");
      return l;
    }
    on.onclick = function () { box.hidden = false; on.hidden = true; inp.focus(); };
    inp.oninput = chk;
    inp.onchange = function () { lnkClean(inp, chk()); };
    inp.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); ok.click(); } };
    ok.onclick = function () {
      var l = chk();
      if (!l) { toast(inp.value.trim() ? "Ссылка не распознана" : "Сначала вставьте ссылку"); inp.focus(); return; }
      if (list.some(function (m) { return m.tip === "ssylka" && m.ssylka === l.url; })) { toast("Эта ссылка уже добавлена"); return; }
      list.push({ id: uid(), tip: "ssylka", st: "ok", ssylka: l.url, site: l.site });
      save(); inp.value = ""; chk(); box.hidden = true; on.hidden = false; redraw();
      toast("Видео " + l.site + " добавлено - на сайте после публикации", 3500);
    };
  }
  function isFile(m) { return m.tip !== "ssylka"; }
  function lnkTile(site, thumb, label) {
    return (thumb ? '<img src="' + esc(thumb) + '" alt="" loading="lazy" onerror="this.remove()">' : "") + '<span class="lk-pl" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg></span><span class="tip">' + esc(label || "Видео · " + site) + "</span>";
  }

  // ---------- общие значения: черновик поверх данных витрины ----------
  function val(sec, k) { var s = S[sec] || {}, b = sec === "master" ? M0 : K0; return s[k] != null ? s[k] : (b[k] || ""); }
  function fld(sec, k, label, o) {
    o = o || {}; var v = val(sec, k), ch = S[sec][k] != null && S[sec][k] !== ((sec === "master" ? M0 : K0)[k] || "");
    var inp = o.area ? '<textarea data-s="' + sec + '" data-k="' + k + '" rows="4">' + esc(v) + "</textarea>" :
      '<input data-s="' + sec + '" data-k="' + k + '" value="' + esc(v) + '"' + (o.voice ? " data-voice" : "") + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : "") + (o.mode ? ' inputmode="' + o.mode + '"' : "") + ">";
    return '<div class="f' + (o.w ? " w" : "") + '"><label>' + label + "</label>" + inp + (o.hint ? "<small>" + o.hint + "</small>" : "") + (ch ? '<span class="was">Было: ' + esc((sec === "master" ? M0 : K0)[k] || "пусто") + "</span>" : "") + "</div>";
  }
  document.addEventListener("input", function (e) {
    var t = e.target, sec = t.getAttribute && t.getAttribute("data-s"); if (!sec) return;
    var k = t.getAttribute("data-k"), base = ((sec === "master" ? M0 : K0)[k] || "");
    if (t.value.trim() === String(base).trim()) delete S[sec][k]; else S[sec][k] = t.value; // лишний пробел - не правка
    if (k === "imya") drawTop();
    if (k === "znak" && sec === "master") { S.znak.tekst = t.value; S.znakEd = true; }
    save();
  });

  // ---------- вкладки ----------
  var TAB = "master";
  [].forEach.call(document.querySelectorAll(".tabs button"), function (b) { b.onclick = function () { go(b.getAttribute("data-t")); }; });
  function go(t) {
    TAB = t;
    [].forEach.call(document.querySelectorAll(".tabs button"), function (b) { b.setAttribute("aria-selected", b.getAttribute("data-t") === t); });
    var nav = document.querySelector(".tabs"), sb = nav && nav.querySelector('[aria-selected="true"]'); // на телефоне вкладки не влезают - показать выбранную
    if (sb && (sb.offsetLeft < nav.scrollLeft || sb.offsetLeft + sb.offsetWidth > nav.scrollLeft + nav.clientWidth)) nav.scrollLeft = sb.offsetLeft - 16;
    ({ master: vMaster, lenta: vLenta, rol: vRol, komnaty: vKomnaty, otzyvy: vOtzyvy, znak: vZnak, fon: vFon, shrift: vShrift, ceny: vCeny, paket: vPaket, pomosh: vPomosh })[t]();
    scrollTo(0, 0);
  }
  function counts() {
    var n = 0; S.novye.concat(S.k).forEach(function (w) { n += (w.media || []).filter(function (m) { return m.st === "ok"; }).length; });
    $("cntL").textContent = n || "";
    var c = changes(), ch = c.m + c.k + (c.logo ? 1 : 0) + n + c.raboty + c.pravka + c.skryt + c.vernut + (c.znak ? 1 : 0) + c.fon + c.komn + c.shrift + c.kalk + c.udalF + c.tochki + c.udalW + c.otz + c.rol;
    $("cntP").textContent = ch || "";
  }

  // ---------- О мастере ----------
  function vMaster() {
    $("main").innerHTML = '<section role="tabpanel"><h1>О мастере</h1><p class="lead">Что видит клиент на витрине: название, кто вы, чем занимаетесь, контакты и знак. Меняйте прямо здесь - всё сохраняется в этом браузере, пока вы не нажмёте «Опубликовать». Текст можно надиктовать кнопкой под полем или вставить готовый - например, продиктованный в WhatsApp или заметках.</p><p class="note" style="margin-top:-6px"><a href="#" id="toHelp">Впервые здесь? Как пользоваться Мастерской</a></p>' +
      '<div class="eyebrow">Знак</div><div class="card"><div class="logo-row"><div class="logo-box" id="lgBox"></div><div><p style="margin-bottom:10px;max-width:420px">Лучше SVG (чёткий при любом размере). Подойдёт и PNG с прозрачным фоном. Знак стоит в шапке витрины и в водяном знаке.</p>' +
      '<div class="btns" style="margin-top:0"><span class="btn l sm file">Загрузить знак<input type="file" id="lgIn" accept=".svg,image/svg+xml,image/png"></span>' + (S.logo ? '<button type="button" class="btn l sm" id="lgDel">Вернуть прежний</button>' : "") + "</div></div></div></div>" +
      '<div class="eyebrow">Мастерская</div><div class="card g2">' +
      fld("master", "imya", "Название (главное на витрине)") + fld("master", "chelovek", "Имя мастера", { hint: "Мелко внизу страницы" }) +
      fld("master", "rol", "Чем занимаетесь", { voice: 1 }) + fld("master", "gorod", "Город, район") +
      fld("master", "opyt", "Опыт", { ph: "7+ лет" }) + fld("master", "rabot", "Сколько работ сделано", { ph: "300+" }) +
      fld("master", "o_sebe", "О себе", { area: 1, w: 1, hint: "2-4 предложения простыми словами: что делаете и чем удобно работать с вами" }) +
      fld("master", "znak", "Надпись водяного знака", { w: 1, hint: "Для новых фото и видео. Где и как стоит знак - во вкладке «Водяной знак»" }) + "</div>" +
      '<div class="eyebrow">Контакты</div><div class="card g2">' +
      fld("kontakty", "whatsapp", "WhatsApp (номер)", { mode: "tel", ph: "79990000000" }) + fld("kontakty", "telegram", "Telegram", { ph: "@имя" }) +
      fld("kontakty", "max", "Max (ссылка)", { ph: "max.ru/...", hint: "В приложении Max: профиль - поделиться - скопировать ссылку" }) +
      fld("kontakty", "telefon", "Телефон для звонка", { mode: "tel" }) + fld("kontakty", "vk", "ВКонтакте", { ph: "vk.ru/..." }) +
      fld("kontakty", "adres", "Адрес или район") + fld("kontakty", "chasy", "Часы работы", { ph: "Пн-Сб 9-19" }) + "</div></section>";
    $("toHelp").onclick = function (e) { e.preventDefault(); go("pomosh"); };
    var box = $("lgBox"); box.innerHTML = LOGO_SVG || (LOGO_RASTER ? "" : '<span style="color:var(--muted);font-size:12px">нет</span>');
    if (!LOGO_SVG && LOGO_RASTER) { var im = new Image(); im.src = URL.createObjectURL(LOGO_RASTER); box.appendChild(im); }
    $("lgIn").onchange = function () {
      var f = this.files[0]; if (!f) return;
      if (f.size > 600 * 1024) { toast("Файл знака больше 600 КБ - нужен попроще"); return; }
      put("logo", f).then(function () { S.logo = { name: f.name, type: f.type || (/\.svg$/i.test(f.name) ? "image/svg+xml" : "image/png") }; S.logoV = (S.logoV || 0) + 1; LOGO_RASTER = null; save(); return loadLogo(); })
        .then(function () { toast("Знак загружен"); vMaster(); });
    };
    if ($("lgDel")) $("lgDel").onclick = function () { del("logo"); delete S.logo; S.logoV = (S.logoV || 0) + 1; LOGO_RASTER = null; save(); loadLogo().then(vMaster); };
    voiceUp($("main"));
  }

  // ---------- Лента ----------
  // поля описания работы: клиент видит их чипами под названием и по нажатию на фото во весь экран (пустые не показываются)
  var WF = [["material", "Материал", "ЛДСП Egger, МДФ эмаль"], ["cvet", "Цвет и отделка", "Тёмно-синий матовый, дуб"], ["razmery", "Размеры", "3,2 x 2,4 м"], ["god", "Год", "2025"]];
  function wfHas(w) { return WF.some(function (f) { return w[f[0]] != null && String(w[f[0]]).trim(); }); }
  function wfInputs(w, base) { return '<div class="g2">' + WF.map(function (f) { var v = w[f[0]] != null ? w[f[0]] : (base && base[f[0]]) || ""; return '<div class="f"><label>' + f[1] + '</label><input data-w="' + f[0] + '" value="' + esc(v) + '" placeholder="' + f[2] + '"></div>'; }).join("") + "</div>"; }
  function ordRooms() { return allRooms(false); }
  function SL() { return window.KR_SLOJ || {}; }
  function refOf(src) { return window.KR_REF ? window.KR_REF(src) : src; } // адрес фото на странице -> "@id" в данных
  // ---------- комнаты: опубликованные + черновик ----------
  function slojKomn() { var K = SL().komnaty || {}; return { novye: K.novye || [], udalit: K.udalit || [], imena: K.imena || {} }; }
  function insRoom(list, k) {
    if (k.posle === "^") { list.unshift(k); return; }
    var at = -1; list.forEach(function (x, j) { if (x.id === k.posle) at = j; });
    if (at >= 0) list.splice(at + 1, 0, k); else list.push(k);
  }
  function allRooms(withDel) {
    var PK = slojKomn(), gone = {}, svoi = {};
    PK.udalit.forEach(function (id) { gone[id] = 1; }); PK.novye.forEach(function (k) { svoi[k.id] = 1; });
    var list = (D.komnaty || []).filter(function (k) { return !gone[k.id]; }).map(function (k) { return { id: k.id, nazvanie: k.nazvanie, hint: k.hint || "", svoj: !!svoi[k.id] }; });
    PK.novye.forEach(function (k) { if (!gone[k.id] && !list.some(function (x) { return x.id === k.id; })) insRoom(list, { id: k.id, nazvanie: k.nazvanie, hint: k.hint || "", posle: k.posle, svoj: true }); });
    S.komn.vernut.forEach(function (id) { if (!list.some(function (x) { return x.id === id; })) list.push({ id: id, nazvanie: PK.imena[id] || "Комната", vern: true }); });
    S.komn.novye.forEach(function (k) { insRoom(list, { id: k.id, nazvanie: k.nazvanie, hint: k.hint || "", posle: k.posle, draft: true }); });
    var dd = {}; S.komn.udalit.forEach(function (d) { dd[d.id] = d; });
    list.forEach(function (k) { if (dd[k.id]) k.del = dd[k.id]; });
    list = sortRooms(list);
    return withDel ? list : list.filter(function (k) { return !k.del; });
  }
  // ---------- порядок комнат и титульные фото ----------
  function poryPub() { var p = SL().poryadok; return Array.isArray(p) ? p : []; }
  function poryCur() { return S.poryadok || poryPub(); }
  function poryCh() { return !!S.poryadok && S.poryadok.join() !== poryPub().join(); }
  function sortRooms(list) {
    var po = poryCur(); if (!po.length) return list;
    var pos = {}, o = list.slice(); po.forEach(function (id, i) { if (pos[id] == null) pos[id] = i; });
    return o.sort(function (a, b) { return (pos[a.id] != null ? pos[a.id] : 1e3 + o.indexOf(a)) - (pos[b.id] != null ? pos[b.id] : 1e3 + o.indexOf(b)); });
  }
  function moveRoom(id, d) {
    var ids = allRooms(true).map(function (k) { return k.id; }), i = ids.indexOf(id), j = i + d;
    if (i < 0 || j < 0 || j >= ids.length) return;
    ids.splice(j, 0, ids.splice(i, 1)[0]);
    S.poryadok = ids; if (!poryCh()) delete S.poryadok; save();
  }
  function titulPub() { var t = SL().titul; return t && typeof t === "object" ? t : {}; }
  function titulOf(id) { return S.titul && id in S.titul ? S.titul[id] : titulPub()[id] || ""; }
  function titulCh() { return S.titul ? Object.keys(S.titul).filter(function (id) { return (S.titul[id] || "") !== (titulPub()[id] || ""); }).length : 0; }
  // фото, которые уже на витрине, у работ комнаты (новые фото черновика можно выбрать после публикации)
  function roomFotos(rid) {
    var out = [];
    (D.raboty || []).forEach(function (w) {
      var e = kEdit(w.id); if (roomOf(w.id) !== rid || (e && (e.udalitW || e.skryt))) return;
      var gone = (e && e.udalit) || [];
      (w.foto || []).forEach(function (f) { if (f && f.src && gone.indexOf(refOf(f.src)) < 0) out.push({ src: f.src, ref: refOf(f.src), t: w.nazvanie }); });
    });
    return out;
  }
  function roomName(id) { var k = allRooms(true).filter(function (x) { return x.id === id; })[0]; return k ? k.nazvanie : ""; }
  function kEdit(id) { return S.k.filter(function (x) { return x.rabota === id; })[0] || null; }
  function roomOf(id) { var e = kEdit(id); if (e && e.komnata) return e.komnata; var w = workById(id); return w ? w.komnata : ""; }
  function worksIn(rid) {
    return (D.raboty || []).filter(function (w) { var e = kEdit(w.id); return roomOf(w.id) === rid && !(e && (e.udalitW || e.skryt)); }).length +
      S.novye.filter(function (w) { return w.komnata === rid; }).length;
  }
  function workById(id) { return (D.raboty || []).filter(function (r) { return r.id === id; })[0] || null; }
  var IC_DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  function roomSel(cur) { return '<select data-w="komnata">' + ordRooms().map(function (k) { return '<option value="' + esc(k.id) + '"' + (cur === k.id ? " selected" : "") + ">" + esc(k.nazvanie) + "</option>"; }).join("") + "</select>"; }
  function workCard(w, isNew, i) {
    var base = isNew ? null : (workById(w.rabota) || {});
    var h = '<div class="card' + (!isNew && (w.skryt || w.udalitW) ? " hidden-w" : "") + '" data-card="' + (isNew ? "n" : "k") + i + '">';
    if (!isNew && w.udalitW) {
      return h + '<div class="row" style="border:0;padding:0"><span class="sp"><b>' + esc(base.nazvanie || "Работа") + '</b><br><span>Удалится с витрины после публикации</span></span><button type="button" class="btn l sm" data-nodel>Не удалять</button></div></div>';
    }
    if (isNew) {
      h += '<div class="g2"><div class="f"><label>Название работы</label><input data-w="nazvanie" data-voice value="' + esc(w.nazvanie || "") + '" placeholder="Кухня с островом в ЖК ..."></div>' +
        '<div class="f"><label>Комната на витрине</label>' + roomSel(w.komnata) + "</div>" +
        '<div class="f w"><label>Рассказ о работе</label><textarea data-w="rasskaz" rows="3" placeholder="Что хотел заказчик, что придумали, сроки, материалы">' + esc(w.rasskaz || "") + "</textarea></div></div>" + wfInputs(w, null);
    } else {
      h += '<div class="g2"><div class="f"><label>Название работы</label><input data-w="nazvanie" data-voice value="' + esc(w.nazvanie != null ? w.nazvanie : base.nazvanie || "") + '"></div>' +
        '<div class="f"><label>Комната на витрине</label>' + roomSel(w.komnata || base.komnata) + "</div>" +
        '<div class="f w"><label>Рассказ о работе</label><textarea data-w="rasskaz" rows="3" placeholder="Что хотел заказчик, что придумали, сроки, материалы">' + esc(w.rasskaz != null ? w.rasskaz : base.rasskaz || "") + "</textarea></div></div>" + wfInputs(w, base) +
        '<div class="mh">Фото на витрине</div><p class="mhs">Нажмите «Точки», чтобы отметить на фото детали с подписями. Корзина - удалить фото с витрины.</p><div class="media cur"></div>' +
        '<label class="chk"><input type="checkbox" data-skryt' + (w.skryt ? " checked" : "") + "> Скрыть эту работу с витрины (потом можно вернуть)</label>";
    }
    if (!isNew) h += '<div class="vcur"></div>';
    h += (isNew ? "" : '<div class="mh">Новые фото и видео</div>') + '<div class="media"></div>' + lnkHTML() + '<div class="btns"><span class="btn sm file">Добавить фото<input type="file" accept="image/*,video/*" multiple data-add></span><button type="button" class="btn sm" data-lnkon>Ссылка на видео</button>' +
      '<button type="button" class="btn l sm" data-rm>' + (isNew ? "Убрать работу" : "Отменить правки") + "</button>" +
      (isNew ? "" : '<button type="button" class="btn l sm" data-delw>Удалить работу</button>') + "</div></div>";
    return h;
  }
  // точки на фото: черновик (w.tochki[ключ]) главнее опубликованного (f.tochki)
  function ptsOf(w, key, f) { return w.tochki && w.tochki[key] ? w.tochki[key] : ((f && f.tochki) || []); }
  function setPts(w, key, list, f) {
    w.tochki = w.tochki || {};
    var pub = JSON.stringify((f && f.tochki) || []);
    if (JSON.stringify(list) === pub) delete w.tochki[key]; else w.tochki[key] = list;
    if (!Object.keys(w.tochki).length) delete w.tochki;
    save();
  }
  // фото, которые уже на витрине (у готовой работы): удалить (с подтверждением) и точки
  function drawCur(card, w) {
    var box = card && card.querySelector(".media.cur"); if (!box) return;
    var base = workById(w.rabota) || {}, F = (base.foto || []).filter(function (f) { return f && f.src; }), del = w.udalit || [];
    if (!F.length) { box.innerHTML = '<p class="mhs" style="grid-column:1/-1">У работы пока нет фото.</p>'; return; }
    box.innerHTML = F.map(function (f, j) {
      var r = refOf(f.src), d = del.indexOf(r) >= 0, n = ptsOf(w, r, f).length;
      return '<div class="m' + (d ? " del" : "") + '" data-j="' + j + '"><img src="' + esc(f.src) + '" alt="" loading="lazy"><span class="tip">' + (j === 0 ? "Обложка" : "Фото " + (j + 1)) + "</span>" +
        (d ? '<span class="st">Удалится после публикации</span><button type="button" class="pt" data-back>Вернуть</button>' :
          '<button type="button" class="x" aria-label="Удалить фото">' + IC_DEL + '</button><button type="button" class="pt" data-pt>Точки' + (n ? " · " + n : "") + "</button>") + "</div>";
    }).join("");
    F.forEach(function (f, j) {
      var el = box.querySelector('[data-j="' + j + '"]'), r = refOf(f.src);
      var x = el.querySelector(".x"), pt = el.querySelector("[data-pt]"), bk = el.querySelector("[data-back]");
      if (x) x.onclick = function () {
        var left = F.filter(function (g) { return (w.udalit || []).indexOf(refOf(g.src)) < 0; }).length + (w.media || []).filter(function (m) { return m.tip !== "video" && isFile(m) && m.st === "ok"; }).length;
        if (left <= 1) { toast("Это последнее фото работы. Сначала добавьте новое - или скройте работу целиком", 4200); return; }
        if (!confirm("Удалить это фото с витрины? После публикации его не будет на сайте.")) return;
        w.udalit = w.udalit || []; if (w.udalit.indexOf(r) < 0) w.udalit.push(r);
        save(); drawCur(card, w);
      };
      if (bk) bk.onclick = function () { w.udalit = (w.udalit || []).filter(function (y) { return y !== r; }); if (!w.udalit.length) delete w.udalit; save(); drawCur(card, w); };
      if (pt) pt.onclick = function () { editPoints(f.src, ptsOf(w, r, f), function (list) { setPts(w, r, list, f); drawCur(card, w); }); };
    });
  }
  // видео, которые уже есть у работы на витрине (файлы и ссылки): убрать с витрины / вернуть (w.udalitV - ключи fajl "@id" или ссылка)
  function vKey(v) { return v.fajl ? refOf(v.fajl) : String(v.ssylka || "").trim(); }
  function drawCurV(card, w) {
    var box = card && card.querySelector(".vcur"); if (!box) return;
    var V = (D.video || []).filter(function (v) { return v && v.rabota === w.rabota && (v.fajl || v.ssylka); }), del = w.udalitV || [];
    if (!V.length) { box.innerHTML = ""; return; }
    box.innerHTML = '<div class="mh">Видео на витрине</div><div class="media cur">' + V.map(function (v, j) {
      var k = vKey(v), d = del.indexOf(k) >= 0, l = v.fajl ? null : vidLink(v.ssylka) || { site: "" };
      return '<div class="m' + (v.fajl ? "" : " lk") + (d ? " del" : "") + '" data-vj="' + j + '">' + (v.fajl ? (v.oblozhka ? '<img src="' + esc(v.oblozhka) + '" alt="">' : "") + '<span class="tip">Видео</span>' : lnkTile(l.site, l.thumb)) +
        (d ? '<span class="st">Уберётся после публикации</span><button type="button" class="pt" data-vback>Вернуть</button>' : '<button type="button" class="x" aria-label="Убрать видео">' + IC_DEL + "</button>") + "</div>";
    }).join("") + "</div>";
    V.forEach(function (v, j) {
      var el = box.querySelector('[data-vj="' + j + '"]'), k = vKey(v), x = el.querySelector(".x"), bk = el.querySelector("[data-vback]");
      if (x) x.onclick = function () { if (!confirm("Убрать это видео с витрины? После публикации его не будет на сайте.")) return; w.udalitV = w.udalitV || []; if (w.udalitV.indexOf(k) < 0) w.udalitV.push(k); save(); drawCurV(card, w); };
      if (bk) bk.onclick = function () { w.udalitV = (w.udalitV || []).filter(function (y) { return y !== k; }); if (!w.udalitV.length) delete w.udalitV; save(); drawCurV(card, w); };
    });
  }
  function vLenta() {
    var opts = (D.raboty || []).map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.nazvanie) + "</option>"; }).join("");
    var SL = window.KR_SLOJ || {}, hid = (SL.skryt || []).filter(function (id) { return !workById(id); });
    $("main").innerHTML = '<section role="tabpanel"><h1>Работы</h1><p class="lead">Добавляйте фото с телефона - водяной знак впечатается сам. Видео выкладывайте в ВК, YouTube или Rutube и добавляйте кнопкой «Ссылка на видео»: на сайте оно откроется прямо в карточке работы. Файлом можно добавить только короткий ролик до 30 секунд.</p><p class="note">Видео для ленты внизу главной (монтаж, процесс, обзоры) добавляйте во вкладке <a href="#" id="toRol">«Лента»</a> - тогда оно не появится среди работ.</p>' +
      (videoOk() ? "" : '<p class="note">Этот браузер не умеет записывать видео со знаком - фото добавляются как обычно. Для видео откройте Мастерскую в <b>Chrome</b> или <b>Safari 15+</b>.</p>') +
      '<div class="eyebrow">Новые работы</div><div id="nw">' + S.novye.map(function (w, i) { return workCard(w, true, i); }).join("") + "</div>" +
      '<div class="btns"><button type="button" class="btn" id="addW">Новая работа</button></div>' +
      '<div class="eyebrow">Готовые работы</div><p class="lead" style="margin-bottom:14px">Поправить название, рассказ и описание, перенести в другую комнату, добавить или удалить фото, поставить точки-детали, скрыть или удалить работу.</p><div id="kw">' + S.k.map(function (w, i) { return workCard(w, false, i); }).join("") + "</div>" +
      '<div class="card"><div class="f"><label>Работа на витрине</label><select id="kSel"><option value="">Выберите работу</option>' + opts + "</select></div></div>" +
      (hid.length ? '<div class="eyebrow">Скрыты с витрины</div><div class="card"><div class="list">' + hid.map(function (id) {
        var back = (S.vernut || []).indexOf(id) >= 0;
        return '<div class="row"><span class="sp"><b>' + esc((SL.imena || {})[id] || "Работа") + "</b>" + (back ? "<br><span>Вернётся после публикации</span>" : "") + '</span><button type="button" class="btn l sm" data-vernut="' + esc(id) + '">' + (back ? "Оставить скрытой" : "Вернуть") + "</button></div>";
      }).join("") + "</div></div>" : "") + "</section>";
    $("toRol").onclick = function (e) { e.preventDefault(); go("rol"); };
    S.novye.forEach(function (w, i) { bindCard(document.querySelector('[data-card="n' + i + '"]'), w, true, i); });
    S.k.forEach(function (w, i) { bindCard(document.querySelector('[data-card="k' + i + '"]'), w, false, i); });
    $("addW").onclick = function () { var k = (ordRooms()[0] || {}).id || ""; S.novye.push({ id: "ms-" + uid(), nazvanie: "", komnata: k, rasskaz: "", media: [] }); save(); vLenta(); var c = document.querySelector('[data-card="n' + (S.novye.length - 1) + '"] input'); if (c) c.focus(); };
    $("kSel").onchange = function () { if (!this.value) return; var id = this.value; var ex = S.k.filter(function (w) { return w.rabota === id; })[0]; if (!ex) { S.k.push({ rabota: id, media: [] }); save(); } vLenta(); var c = document.querySelector('[data-card="k' + (ex ? S.k.indexOf(ex) : S.k.length - 1) + '"]'); if (c) c.scrollIntoView({ block: "center" }); };
    [].forEach.call(document.querySelectorAll("[data-vernut]"), function (b) { b.onclick = function () {
      var id = b.getAttribute("data-vernut"); S.vernut = S.vernut || []; var j = S.vernut.indexOf(id);
      if (j >= 0) S.vernut.splice(j, 1); else S.vernut.push(id); save(); vLenta();
    }; });
    voiceUp($("main"));
  }
  function bindCard(card, w, isNew, i) {
    if (!card) return;
    w.media = w.media || []; card._w = w;
    var nd = card.querySelector("[data-nodel]");
    if (nd) { nd.onclick = function () { delete w.udalitW; save(); vLenta(); }; return; }
    drawMedia(card, w.media); if (!isNew) { drawCur(card, w); drawCurV(card, w); }
    bindLnk(card, w.media, function () { drawMedia(card, w.media); });
    var dw = card.querySelector("[data-delw]");
    if (dw) dw.onclick = function () {
      var b = workById(w.rabota) || {};
      if (!confirm("Удалить работу «" + (b.nazvanie || "") + "» с витрины совсем? Её фото и описание пропадут с сайта после публикации. Если работа может ещё пригодиться - лучше поставьте галочку «Скрыть».")) return;
      w.media.forEach(function (m) { del("m:" + m.id); del("o:" + m.id); del("k:" + m.id); });
      S.k[i] = { rabota: w.rabota, udalitW: true, media: [] }; save(); vLenta();
    };
    var base = isNew ? null : (workById(w.rabota) || {});
    [].forEach.call(card.querySelectorAll("[data-w]"), function (e) { e.addEventListener(e.tagName === "SELECT" ? "change" : "input", function () {
      var k = e.getAttribute("data-w");
      if (!isNew && e.value.trim() === String(base[k] || "").trim()) delete w[k]; else w[k] = e.value; // у готовой работы храним только изменённое
      save();
    }); });
    var sk = card.querySelector("[data-skryt]");
    if (sk) sk.onchange = function () { if (sk.checked) w.skryt = true; else delete w.skryt; card.classList.toggle("hidden-w", sk.checked); save(); };
    card.querySelector("[data-add]").onchange = function () {
      var fs = [].slice.call(this.files); this.value = "";
      // по одному: видео пишутся в реальном времени, фото - быстро
      fs.reduce(function (p, f) { return p.then(function () { return /^video\//.test(f.type) ? addVideo(f, w.media, card, "rabota") : addPhoto(f, w.media, card); }); }, Promise.resolve())
        .then(function () { var bad = w.media.filter(function (m) { return m.st === "err"; }).length; toast(bad ? "Готово, но не всё получилось - см. отметки" : "Добавлено со знаком"); });
    };
    card.querySelector("[data-rm]").onclick = function () {
      if (w.media.length && !confirm("Убрать вместе с " + w.media.length + " " + plural(w.media.length, ["файлом", "файлами", "файлами"]) + "?")) return;
      w.media.forEach(function (m) { del("m:" + m.id); del("o:" + m.id); del("k:" + m.id); });
      (isNew ? S.novye : S.k).splice(i, 1); save(); vLenta();
    };
  }
  function drawMedia(card, list) {
    var box = card && card.querySelector(".media:not(.cur)"); if (!box) return;
    var w = card._w || {};
    box.innerHTML = list.map(function (m, j) {
      if (m.tip === "ssylka") { var l = vidLink(m.ssylka) || {}; return '<div class="m lk" data-j="' + j + '">' + lnkTile(m.site || l.site || "", l.thumb) + '<button type="button" class="x" aria-label="Убрать">' + IC_X + '</button><span class="st">' + esc(m.ssylka.replace(/^https?:\/\/(www\.|m\.)?/, "").slice(0, 40)) + "</span></div>"; }
      var st = m.st === "work" ? (m.tip === "video" ? "Видео: впечатываю знак..." : "Фото: впечатываю знак...") : m.st === "err" ? esc(m.err || "Ошибка") : m.tip === "video" ? (m.dur || 0) + " с, " + Math.round((m.size || 0) / 1048576 * 10) / 10 + " МБ" : "";
      return '<div class="m' + (m.st === "err" ? " err" : "") + '" data-j="' + j + '"><span class="tip">' + (m.tip === "video" ? "Видео" : "Фото") + "</span>" +
        (m.st === "work" ? "" : '<button type="button" class="x" aria-label="Убрать">' + IC_X + "</button>") + (st ? '<span class="st">' + st + "</span>" : "") +
        (m.st === "ok" && m.tip !== "video" ? '<button type="button" class="pt" data-pt>Точки' + (ptsOf(w, "m:" + m.id).length ? " · " + ptsOf(w, "m:" + m.id).length : "") + "</button>" : "") + "</div>";
    }).join("");
    list.forEach(function (m, j) {
      var el = box.querySelector('[data-j="' + j + '"]'); if (!el) return;
      if (m.st === "ok" && isFile(m)) blobUrl(m.tip === "video" ? "k:" + m.id : "m:" + m.id).then(function (u) { if (u && el.isConnected) el.insertAdjacentHTML("afterbegin", '<img src="' + u + '" alt="">'); });
      var x = el.querySelector(".x"); if (x) x.onclick = function () { del("m:" + m.id); del("o:" + m.id); del("k:" + m.id); list.splice(j, 1); if (w.tochki) { delete w.tochki["m:" + m.id]; if (!Object.keys(w.tochki).length) delete w.tochki; } save(); drawMedia(card, list); };
      var pt = el.querySelector("[data-pt]");
      if (pt) pt.onclick = function () { blobUrl("m:" + m.id).then(function (u) { if (!u) { toast("Фото не найдено в черновике"); return; } editPoints(u, ptsOf(w, "m:" + m.id), function (pl) { setPts(w, "m:" + m.id, pl, null); drawMedia(card, list); }); }); };
    });
  }

  // ---------- точки-детали на фото ----------
  // Как у стартовых работ ("Детали крупным планом"): нажатие на фото ставит точку, у точки - подпись и пара слов.
  // Клиент видит плюсики на фото и список деталей в описании; нажатие приближает фото к точке.
  function editPoints(src, list, onSave) {
    var P = JSON.parse(JSON.stringify(list || [])), back = document.activeElement, moved = false;
    var ov = document.createElement("div"); ov.className = "pe"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Точки на фото");
    ov.innerHTML = '<div class="pe-top"><b>Точки на фото</b><span class="sp"></span><button type="button" class="btn l sm" data-x>Отмена</button><button type="button" class="btn sm" data-ok>Сохранить</button></div>' +
      '<div class="pe-sc"><p class="pe-h">Нажмите на фото там, где нужна точка, и подпишите её. Точку можно перетащить. Клиент увидит плюсик, а в описании - список «Детали крупным планом».</p>' +
      '<div class="pe-ph"><div class="pe-in"><img alt="" draggable="false"><div class="pe-pts"></div></div></div><div class="pe-list"></div></div>';
    document.body.appendChild(ov); document.documentElement.classList.add("pe-on");
    var img = ov.querySelector("img"), box = ov.querySelector(".pe-in"), dots = ov.querySelector(".pe-pts"), lst = ov.querySelector(".pe-list");
    img.src = src;
    function r1(v) { return Math.round(v * 10) / 10; }
    function drawDots() {
      dots.innerHTML = P.map(function (t, i) { return '<button type="button" class="pe-p" data-i="' + i + '" style="left:' + t.x + "%;top:" + t.y + '%" aria-label="Точка ' + (i + 1) + '">' + (i + 1) + "</button>"; }).join("");
    }
    function drawList(focus) {
      lst.innerHTML = P.length ? P.map(function (t, i) {
        return '<div class="pe-r" data-i="' + i + '"><i>' + (i + 1) + '</i><div class="pe-f"><input data-n="' + i + '" value="' + esc(t.nazvanie) + '" placeholder="Подпись, например: Подсветка цоколя" maxlength="60">' +
          '<textarea data-t="' + i + '" rows="2" placeholder="Пару слов подробнее (можно не писать)" maxlength="300">' + esc(t.tekst || "") + '</textarea></div><button type="button" class="pe-d" data-d="' + i + '" aria-label="Убрать точку ' + (i + 1) + '">' + IC_X + "</button></div>";
      }).join("") : '<p class="pe-e">Точек пока нет. Нажмите на фото.</p>';
      if (focus != null) { var f = lst.querySelector('[data-n="' + focus + '"]'); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: "nearest", behavior: "smooth" }); } }
    }
    function draw(focus) { drawDots(); drawList(focus); }
    draw();
    lst.addEventListener("input", function (e) {
      var n = e.target.getAttribute("data-n"), t = e.target.getAttribute("data-t");
      if (n != null) P[+n].nazvanie = e.target.value; else if (t != null) P[+t].tekst = e.target.value;
    });
    lst.addEventListener("click", function (e) { var d = e.target.closest("[data-d]"); if (d) { P.splice(+d.getAttribute("data-d"), 1); draw(); } });
    var drag = null;
    box.addEventListener("pointerdown", function (e) {
      var b = e.target.closest(".pe-p"); if (!b) return;
      e.preventDefault(); drag = { i: +b.getAttribute("data-i"), b: b, x: e.clientX, y: e.clientY, m: false };
      try { b.setPointerCapture(e.pointerId); } catch (er) {}
    });
    box.addEventListener("pointermove", function (e) {
      if (!drag) return;
      if (!drag.m && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 6) return;
      drag.m = true; var r = img.getBoundingClientRect();
      var t = P[drag.i]; t.x = r1(Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100))); t.y = r1(Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)));
      drag.b.style.left = t.x + "%"; drag.b.style.top = t.y + "%";
    });
    box.addEventListener("pointerup", function (e) {
      if (drag) { var d = drag; drag = null; moved = true; if (!d.m) drawList(d.i); return; }
      if (e.target.closest(".pe-p")) return;
      var r = img.getBoundingClientRect(); if (!r.width) return;
      if (P.length >= 12) { toast("Не больше 12 точек на одном фото"); return; }
      P.push({ x: r1((e.clientX - r.left) / r.width * 100), y: r1((e.clientY - r.top) / r.height * 100), nazvanie: "", tekst: "" });
      draw(P.length - 1);
    });
    box.addEventListener("pointercancel", function () { drag = null; });
    function close() { ov.remove(); document.documentElement.classList.remove("pe-on"); removeEventListener("keydown", key); if (back && back.focus) back.focus({ preventScroll: true }); }
    function key(e) { if (e.key === "Escape") close(); }
    addEventListener("keydown", key);
    ov.querySelector("[data-x]").onclick = close;
    ov.querySelector("[data-ok]").onclick = function () {
      P.forEach(function (t) { t.nazvanie = String(t.nazvanie || "").trim(); t.tekst = String(t.tekst || "").trim(); });
      var bad = -1; P.forEach(function (t, i) { if (!t.nazvanie && bad < 0) bad = i; });
      if (bad >= 0) { toast("Подпишите точку " + (bad + 1) + " - или уберите её"); drawList(bad); return; }
      onSave(P); close(); toast(P.length ? "Точки сохранены. Они появятся на витрине после публикации" : "Точек нет");
    };
  }

  // ---------- Комнаты ----------
  var DELR = null; // комната, для которой открыт вопрос "куда перенести работы"
  var TITR = null; // комната, для которой открыт выбор титульного фото
  function vKomnaty() {
    var R = allRooms(true), live = R.filter(function (k) { return !k.del; }), PK = slojKomn();
    var gone = PK.udalit.filter(function (id) { return S.komn.vernut.indexOf(id) < 0; });
    var h = '<section role="tabpanel"><h1>Комнаты</h1><p class="lead">Комнаты - это разделы дома на витрине. Можно добавить свою (гараж, подвал, мансарда, баня) и удалить ненужную. Новая комната появится в доме, когда в ней будет хотя бы одна работа: выберите её в карточке работы.</p>' +
      '<div class="eyebrow">Комнаты в доме</div><p class="mhs" style="margin:-6px 0 12px">Сверху вниз, как в доме. Стрелки меняют порядок, нажатие на фото - выбрать титульное фото комнаты.</p><div class="card"><div class="list kl">' + R.map(function (k) {
        var n = worksIn(k.id), st = k.del ? "Удалится после публикации" + (k.del.kuda ? ", работы - в «" + esc(roomName(k.del.kuda)) + "»" : n ? ", работы скроются" : "") :
          (n + " " + plural(n, ["работа", "работы", "работ"]) + (k.draft ? " · новая, появится после публикации" : k.vern ? " · вернётся после публикации" : k.svoj ? " · ваша комната" : "") + (!n && (k.draft || k.svoj) ? " · без работ в доме не видна" : ""));
        var tf = !k.del && n ? roomFotos(k.id) : [], tr = titulOf(k.id), tc = tf.filter(function (f) { return f.ref === tr; })[0] || tf[0];
        var li = live.indexOf(k);
        var row = '<div class="row' + (k.del ? " hidden-w" : "") + '">' +
          (tc ? '<button type="button" class="ktit" data-tit="' + esc(k.id) + '" aria-expanded="' + (TITR === k.id) + '" aria-label="Титульное фото комнаты «' + esc(k.nazvanie) + '»" title="Титульное фото"><img src="' + esc(tc.src) + '" alt="" loading="lazy" decoding="async"></button>' : "") +
          '<span class="sp"><b>' + esc(k.nazvanie) + "</b><br><span>" + st + "</span></span>" +
          (k.del ? "" : '<span class="kmv"><button type="button" class="btn l sm" data-up="' + esc(k.id) + '" aria-label="Выше"' + (li <= 0 ? " disabled" : "") + '>&#8593;</button><button type="button" class="btn l sm" data-dn="' + esc(k.id) + '" aria-label="Ниже"' + (li < 0 || li >= live.length - 1 ? " disabled" : "") + ">&#8595;</button></span>") +
          (k.del ? '<button type="button" class="btn l sm" data-undel="' + esc(k.id) + '">Не удалять</button>' : '<button type="button" class="btn l sm" data-del="' + esc(k.id) + '">Удалить</button>') + "</div>";
        if (TITR === k.id && tf.length) {
          row += '<div class="kdel"><p>Титульное фото - его видно на комнате в доме. Выберите любое фото этой комнаты.</p><div class="fon-pick" data-tpick="' + esc(k.id) + '">' +
            tf.map(function (f) { return '<button type="button" data-ref="' + esc(f.ref) + '" aria-pressed="' + (f === tc) + '" aria-label="' + esc(f.t) + '"><img src="' + esc(f.src) + '" alt="" loading="lazy" decoding="async"></button>'; }).join("") +
            '</div><div class="btns">' + (tr ? '<button type="button" class="btn l sm" data-tfirst="' + esc(k.id) + '">Первое фото, как было</button>' : "") + '<button type="button" class="btn l sm" id="kTitX">Готово</button></div></div>';
        }
        if (DELR === k.id && !k.del) {
          var others = live.filter(function (x) { return x.id !== k.id; });
          row += '<div class="kdel"><p>В комнате ' + n + " " + plural(n, ["работа", "работы", "работ"]) + ". Что с ними сделать?</p>" +
            '<div class="f"><select id="kKuda">' + others.map(function (x) { return '<option value="' + esc(x.id) + '">Перенести в «' + esc(x.nazvanie) + "»</option>"; }).join("") +
            '<option value="">Скрыть с витрины (вернуть можно во вкладке «Работы»)</option></select></div>' +
            '<div class="btns"><button type="button" class="btn sm" id="kDelGo">Удалить комнату</button><button type="button" class="btn l sm" id="kDelNo">Отмена</button></div></div>';
        }
        return row;
      }).join("") + "</div></div>" +
      '<div class="eyebrow">Новая комната</div><div class="card"><div class="g2">' +
      '<div class="f"><label for="kNm">Название</label><input id="kNm" data-voice maxlength="40" placeholder="Гараж"></div>' +
      '<div class="f"><label for="kHint">Что там бывает</label><input id="kHint" maxlength="60" placeholder="стеллажи, верстаки, шкафы для инструмента"><small>Мелкая подпись под названием в доме. Можно не писать.</small></div>' +
      '<div class="f w"><label for="kPos">Место в доме</label><select id="kPos"><option value="">В конце</option><option value="^">Первой</option>' +
      live.map(function (x) { return '<option value="' + esc(x.id) + '">После «' + esc(x.nazvanie) + "»</option>"; }).join("") + "</select><small>Комнаты стоят в доме по порядку, сверху вниз. Порядок меняют стрелки в списке выше.</small></div>" +
      '</div><div class="btns"><button type="button" class="btn" id="kAdd">Добавить комнату</button></div></div>' +
      (gone.length ? '<div class="eyebrow">Удалённые комнаты</div><div class="card"><div class="list">' + gone.map(function (id) {
        return '<div class="row"><span class="sp"><b>' + esc(PK.imena[id] || "Комната") + '</b></span><button type="button" class="btn l sm" data-vern="' + esc(id) + '">Вернуть</button></div>';
      }).join("") + "</div></div>" : "") + "</section>";
    $("main").innerHTML = h;
    [].forEach.call(document.querySelectorAll("[data-del]"), function (b) { b.onclick = function () {
      var id = b.getAttribute("data-del");
      if (live.length <= 1) { toast("Должна остаться хотя бы одна комната"); return; }
      if (!worksIn(id)) { if (!confirm("Удалить комнату «" + roomName(id) + "»?")) return; delRoom(id, ""); return; }
      DELR = id; vKomnaty(); var k = $("kKuda"); if (k) k.focus();
    }; });
    if ($("kDelGo")) $("kDelGo").onclick = function () { var id = DELR; DELR = null; delRoom(id, $("kKuda").value); };
    [].forEach.call(document.querySelectorAll("[data-up],[data-dn]"), function (b) { b.onclick = function () {
      var id = b.getAttribute("data-up") || b.getAttribute("data-dn"); moveRoom(id, b.hasAttribute("data-up") ? -1 : 1); vKomnaty();
      var nb = document.querySelector('[data-' + (b.hasAttribute("data-up") ? "up" : "dn") + '="' + id + '"]'); if (nb && !nb.disabled) nb.focus(); else { nb = document.querySelector('[data-up="' + id + '"],[data-dn="' + id + '"]'); if (nb) nb.focus(); }
    }; });
    [].forEach.call(document.querySelectorAll("[data-tit]"), function (b) { b.onclick = function () { var id = b.getAttribute("data-tit"); TITR = TITR === id ? null : id; vKomnaty(); }; });
    function setTit(id, ref) { S.titul = S.titul || {}; S.titul[id] = ref; if ((titulPub()[id] || "") === ref) delete S.titul[id]; if (!Object.keys(S.titul).length) delete S.titul; save(); }
    [].forEach.call(document.querySelectorAll("[data-tpick]"), function (g) { g.onclick = function (e) {
      var b = e.target.closest("button[data-ref]"); if (!b) return;
      setTit(g.getAttribute("data-tpick"), b.getAttribute("data-ref")); toast("Титульное фото выбрано. На витрине - после публикации"); vKomnaty();
    }; });
    [].forEach.call(document.querySelectorAll("[data-tfirst]"), function (b) { b.onclick = function () { setTit(b.getAttribute("data-tfirst"), ""); vKomnaty(); }; });
    if ($("kTitX")) $("kTitX").onclick = function () { TITR = null; vKomnaty(); };
    if ($("kDelNo")) $("kDelNo").onclick = function () { DELR = null; vKomnaty(); };
    [].forEach.call(document.querySelectorAll("[data-undel]"), function (b) { b.onclick = function () { var id = b.getAttribute("data-undel"); S.komn.udalit = S.komn.udalit.filter(function (d) { return d.id !== id; }); save(); vKomnaty(); }; });
    [].forEach.call(document.querySelectorAll("[data-vern]"), function (b) { b.onclick = function () { S.komn.vernut.push(b.getAttribute("data-vern")); save(); toast("Комната вернётся после публикации"); vKomnaty(); }; });
    $("kAdd").onclick = function () {
      var nm = $("kNm").value.trim().replace(/\s+/g, " ");
      if (!nm) { toast("Напишите название комнаты"); $("kNm").focus(); return; }
      if (allRooms(false).some(function (x) { return x.nazvanie.toLowerCase() === nm.toLowerCase(); })) { toast("Комната «" + nm + "» уже есть"); return; }
      nm = nm.charAt(0).toUpperCase() + nm.slice(1);
      S.komn.novye.push({ id: "k-" + uid(), nazvanie: nm, hint: $("kHint").value.trim(), posle: $("kPos").value });
      save(); toast("Комната «" + nm + "» добавлена. Теперь выберите её в карточке работы"); vKomnaty();
    };
    voiceUp($("main"));
  }
  function delRoom(id, kuda) {
    var rest = allRooms(false).filter(function (x) { return x.id !== id; }), to = kuda || (rest[0] || {}).id || "";
    S.novye.forEach(function (w) { if (w.komnata === id) w.komnata = to; }); // новые работы черновика - в выбранную комнату (или в первую)
    var j = -1; S.komn.novye.forEach(function (k, i) { if (k.id === id) j = i; });
    if (j >= 0) { // своя ещё не опубликованная комната - просто убрать
      S.komn.novye.splice(j, 1);
      S.komn.novye.forEach(function (k) { if (k.posle === id) k.posle = ""; });
    } else {
      S.komn.vernut = S.komn.vernut.filter(function (x) { return x !== id; });
      S.komn.udalit.push({ id: id, kuda: kuda, nazvanie: roomName(id) });
    }
    save(); toast("Комната удалится после публикации"); vKomnaty();
  }

  // ---------- Отзывы ----------
  // Клиент пишет отзыв на сайте (vitrina/dizajn2/otzyv-forma.js), он приходит мастеру в WhatsApp текстом с метками
  // ("Имя:", "Отзыв:" ...) и фото. Здесь мастер вставляет сообщение - поля заполняются сами; правит, удаляет, отвечает.
  // Черновик - S.otz: весь список отзывов мастера (как будет на сайте). Нет S.otz - список не трогали.
  // Контакт (kontakt) живёт только в черновике этого устройства и на сайт не уходит.
  function otzPub() { return (D.otzyvy || []).filter(function (o) { return o && o.id; }); }
  function otzList() {
    if (!S.otz) S.otz = otzPub().map(function (o) { return { id: o.id, imya: o.imya || "", tekst: o.tekst || "", data: o.data || "", otkuda: o.otkuda || "", otvet: o.otvet || "", rabota: o.rabota || "",
      foto: (o.foto || []).map(function (f) { return { src: f.src }; }), video: (o.video || []).map(function (v) { return v.fajl ? { fajl: v.fajl, oblozhka: v.oblozhka || "" } : { ssylka: v.ssylka }; }), media: [] }; });
    return S.otz;
  }
  function otzSig(L) { return JSON.stringify(L.map(function (o) { return [o.id, o.imya, o.tekst, o.data, o.otkuda, o.otvet, (o.foto || []).map(function (f) { return refOf(f.src); }), (o.video || []).map(function (v) { return v.fajl ? refOf(v.fajl) : v.ssylka; }), (o.media || []).filter(function (m) { return m.st === "ok"; }).length]; })); }
  function otzCh() { return S.otz ? (otzSig(S.otz) !== otzSig(otzPub().map(function (o) { return Object.assign({ media: [] }, o); })) ? 1 : 0) : 0; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  // разбор сообщения из формы сайта; без меток - весь текст в отзыв
  function parseOtz(t) {
    t = String(t || "").replace(/\r/g, "");
    var i = t.indexOf("Отзыв для сайта"); if (i > 0) t = t.slice(i);
    var o = { imya: "", otkuda: "", kontakt: "", tekst: "" }, lines = t.split("\n"), body = -1;
    lines.forEach(function (l, j) {
      if (body >= 0) return;
      var m = /^\s*(Имя|Откуда узнал\(а\)|Контакт|Отзыв)\s*:\s*(.*)$/.exec(l);
      if (!m) return;
      if (m[1] === "Имя") o.imya = m[2].trim(); else if (m[1] === "Контакт") o.kontakt = m[2].trim(); else if (m[1] === "Отзыв") { body = j; if (m[2].trim()) o.tekst = m[2].trim(); }
      else o.otkuda = m[2].trim();
    });
    if (body >= 0) o.tekst = (o.tekst ? o.tekst + "\n" : "") + lines.slice(body + 1).join("\n").trim();
    else if (!o.imya) o.tekst = t.trim();
    o.tekst = o.tekst.replace(/\n{3,}/g, "\n\n").trim();
    return o;
  }
  var OTZ_OPEN = null;
  function vOtzyvy() {
    var L = otzList();
    var h = '<section role="tabpanel"><h1>Отзывы</h1><p class="lead">Клиент пишет отзыв на сайте - он приходит вам в WhatsApp. Перепечатывать ничего не нужно:</p>' +
      '<ol class="how" style="margin-top:0"><li>В WhatsApp нажмите на сообщение с отзывом и подержите - «Копировать».</li><li>Здесь нажмите «Вставить из WhatsApp»: имя, текст и откуда узнал заполнятся сами. Контакт клиента на сайте не показывается.</li><li>Фото из чата сохраните в галерею и добавьте кнопкой «Добавить фото» в карточке отзыва. К отзывам - только фото, без видео.</li><li>Вкладка «Опубликовать» - «Опубликовать на сайт». Через 1-2 минуты отзыв на витрине.</li></ol>' +
      '<div class="eyebrow">Новый отзыв</div><div class="card"><div class="f"><label for="oPaste">Сообщение из WhatsApp</label><textarea id="oPaste" rows="4" placeholder="Нажмите на сообщение в WhatsApp - «Копировать» - и вставьте сюда"></textarea></div>' +
      '<div class="btns">' + (navigator.clipboard && navigator.clipboard.readText ? '<button type="button" class="btn" id="oClip">Вставить из WhatsApp</button>' : "") + '<button type="button" class="btn' + (navigator.clipboard && navigator.clipboard.readText ? " l" : "") + '" id="oParse">Разобрать и добавить</button><button type="button" class="btn l" id="oNew">Написать вручную</button></div></div>' +
      '<div class="eyebrow">Отзывы на сайте' + (L.length ? " · " + L.length : "") + '</div>' +
      (L.length ? "" : '<p class="mhs">Пока нет ни одного. Первый отзыв можно попросить у довольного клиента: ссылка на сайт - раздел «Отзывы» - «Оставить отзыв».</p>') +
      L.map(function (o, i) {
        var nm = (o.media || []).filter(function (m) { return m.st === "ok"; }).length + (o.foto || []).length + (o.video || []).length;
        if (OTZ_OPEN !== o.id) return '<div class="card otzc otzs" data-oi="' + i + '"><button type="button" class="otzh" data-oo="' + esc(o.id) + '"><b>' + esc(o.imya || "Без имени") + "</b><span>" + esc((o.tekst || "").slice(0, 120)) + ((o.tekst || "").length > 120 ? "..." : "") + "</span><small>" +
          [o.data ? o.data.split("-").reverse().join(".") : "", nm ? nm + ((o.video || []).length ? " фото/видео" : " фото") : "", o.otvet ? "есть ответ" : "без ответа"].filter(Boolean).join(" · ") + "</small></button></div>";
        return '<div class="card otzc" data-oi="' + i + '"><div class="g2">' +
          '<div class="f"><label>Имя и фамилия</label><input data-o="imya" value="' + esc(o.imya) + '"></div>' +
          '<div class="f"><label>Дата</label><input type="date" data-o="data" value="' + esc(o.data) + '"></div>' +
          '<div class="f"><label>Откуда узнал(а)</label><input data-o="otkuda" value="' + esc(o.otkuda) + '" placeholder="По рекомендации знакомых"></div>' +
          '<div class="f"><label>Контакт</label><input data-o="kontakt" value="' + esc(o.kontakt || "") + '"><small>Только для вас, на сайт не попадает.</small></div></div>' +
          '<div class="f"><label>Отзыв</label><textarea data-o="tekst" rows="6">' + esc(o.tekst) + "</textarea></div>" +
          ((o.foto || []).length || (o.video || []).length ? '<div class="mh">' + ((o.video || []).length ? "Фото и видео на сайте" : "Фото на сайте") + '</div><div class="media cur">' +
            (o.foto || []).map(function (f, j) { return '<div class="m"><img src="' + esc(f.src) + '" alt=""><button type="button" class="x" data-ofx="' + j + '" aria-label="Убрать фото">' + IC_X + "</button></div>"; }).join("") +
            (o.video || []).map(function (v, j) { var l = v.fajl ? null : vidLink(v.ssylka) || { site: "" }; return '<div class="m' + (l ? " lk" : "") + '">' + (l ? lnkTile(l.site, l.thumb) : (v.oblozhka ? '<img src="' + esc(v.oblozhka) + '" alt="">' : "") + '<span class="tip">Видео</span>') + '<button type="button" class="x" data-ovx="' + j + '" aria-label="Убрать видео">' + IC_X + "</button></div>"; }).join("") + "</div>" : "") +
          '<div class="mh">' + ((o.foto || []).length || (o.video || []).length ? "Добавить ещё" : "Фото от клиента") + '</div><div class="media"></div><div class="btns"><span class="btn sm l file">Добавить фото<input type="file" accept="image/*" multiple data-oadd></span></div>' +
          '<div class="f" style="margin-top:16px"><label>Ваш ответ</label><textarea data-o="otvet" rows="3" placeholder="Спасибо за отзыв! ...">' + esc(o.otvet) + "</textarea><small>Ответ будет виден под отзывом. Можно не писать.</small></div>" +
          '<div class="btns"><button type="button" class="btn sm" data-oc>Свернуть</button><button type="button" class="btn l sm" data-odel>Удалить отзыв</button></div></div>';
      }).join("") + "</section>";
    $("main").innerHTML = h;
    function fromText(t) {
      if (!t.trim()) { toast("Сначала вставьте сообщение"); $("oPaste").focus(); return; }
      var p = parseOtz(t); if (!p.tekst) { toast("Не нашёл текст отзыва - проверьте сообщение"); return; }
      addOtz(p); toast(p.imya ? "Отзыв от " + p.imya + " добавлен. Добавьте фото из чата и опубликуйте во вкладке «Опубликовать»" : "Отзыв добавлен - впишите имя", 5000);
    }
    $("oParse").onclick = function () { fromText($("oPaste").value); };
    // одной кнопкой из буфера обмена: браузер спросит разрешение один раз; отказ - вставить в поле вручную
    if ($("oClip")) $("oClip").onclick = function () {
      navigator.clipboard.readText().then(function (t) {
        if (!/Отзыв/.test(t || "")) { $("oPaste").value = t || ""; toast("В буфере не отзыв. Скопируйте сообщение в WhatsApp и нажмите ещё раз", 5000); return; }
        $("oPaste").value = t; fromText(t);
      }, function () { toast("Браузер не дал прочитать буфер - вставьте сообщение в поле (нажать и подержать - «Вставить»)", 6000); $("oPaste").focus(); });
    };
    $("oNew").onclick = function () { addOtz({ imya: "", otkuda: "", kontakt: "", tekst: "" }); };
    [].forEach.call(document.querySelectorAll("[data-oo]"), function (b) { b.onclick = function () { OTZ_OPEN = b.getAttribute("data-oo"); vOtzyvy(); var c = document.querySelector(".otzc:not(.otzs)"); if (c) c.scrollIntoView({ block: "start" }); }; });
    [].forEach.call(document.querySelectorAll(".otzc:not(.otzs)"), function (card) {
      var o = L[+card.getAttribute("data-oi")]; card._w = o; o.media = o.media || [];
      drawMedia(card, o.media); // к отзывам с 2026-11-30 только фото (решение мастера); старые видео отзывов можно убрать крестиком
      [].forEach.call(card.querySelectorAll("[data-o]"), function (e) { e.addEventListener("input", function () { o[e.getAttribute("data-o")] = e.value; save(); }); });
      [].forEach.call(card.querySelectorAll("[data-ofx]"), function (b) { b.onclick = function () { o.foto.splice(+b.getAttribute("data-ofx"), 1); save(); vOtzyvy(); }; });
      [].forEach.call(card.querySelectorAll("[data-ovx]"), function (b) { b.onclick = function () { o.video.splice(+b.getAttribute("data-ovx"), 1); save(); vOtzyvy(); }; });
      card.querySelector("[data-oadd]").onchange = function () {
        var fs = [].slice.call(this.files); this.value = "";
        var nv = fs.filter(function (f) { return !/^image\//.test(f.type); }).length; fs = fs.filter(function (f) { return /^image\//.test(f.type); });
        if (!fs.length) { if (nv) toast("К отзыву добавляются только фото - видео пропущено", 4000); return; }
        fs.reduce(function (p, f) { return p.then(function () { return addPhoto(f, o.media, card); }); }, Promise.resolve())
          .then(function () { toast(o.media.some(function (m) { return m.st === "err"; }) ? "Готово, но не всё получилось - см. отметки" : nv ? "Фото добавлены. Видео к отзыву не добавляется" : "Добавлено", nv ? 4000 : undefined); });
      };
      card.querySelector("[data-oc]").onclick = function () { OTZ_OPEN = null; vOtzyvy(); };
      card.querySelector("[data-odel]").onclick = function () {
        if (!confirm("Удалить отзыв" + (o.imya ? " от " + o.imya : "") + "? С сайта он пропадёт после публикации.")) return;
        (o.media || []).forEach(function (m) { del("m:" + m.id); del("o:" + m.id); del("k:" + m.id); });
        L.splice(L.indexOf(o), 1); OTZ_OPEN = null; save(); vOtzyvy(); toast("Отзыв удалится с сайта после публикации");
      };
    });
    voiceUp($("main"));
  }
  function addOtz(p) {
    var L = otzList(), o = { id: "o-" + uid(), imya: p.imya || "", tekst: p.tekst || "", data: today(), otkuda: p.otkuda || "", kontakt: p.kontakt || "", otvet: "", foto: [], video: [], media: [] };
    L.unshift(o); OTZ_OPEN = o.id; save(); vOtzyvy();
    var c = document.querySelector(".otzc:not(.otzs)"); if (c) { c.scrollIntoView({ block: "start" }); var n = c.querySelector('[data-o="' + (o.imya ? "tekst" : "imya") + '"]'); if (n) n.focus({ preventScroll: true }); }
  }

  // ---------- Лента (2026-12-01, голосовые мастера) ----------
  // Видео внизу главной, под домом. Живёт отдельно от работ: эти видео не попадают в комнаты, а видео работ - в ленту.
  // Главный путь - ссылка на ВК, YouTube, Rutube (по желанию с обложкой из галереи), запасной - короткий ролик файлом.
  // Черновик - S.rol: весь список ленты (как будет на сайте), свежие сверху. Нет S.rol - ленту не трогали.
  // Элементы: опубликованные { id, nazvanie, ssylka | fajl, oblozhka (адрес), w, h }; новая ссылка { id, nazvanie, ssylka, site };
  // новый ролик файлом { id, nazvanie, tip: "video", ext, w, h, dur, size } (файлы "m:id" и кадр "k:id").
  // cov: true - новая обложка в черновике (файл "c:id"), covV - номер замены (для подсчёта изменений).
  function rolPub() { return (Array.isArray(D.lenta) ? D.lenta : []).filter(function (v) { return v && (v.fajl || v.ssylka); }); }
  function rolList() {
    if (!S.rol) S.rol = rolPub().map(function (v, i) { var o = { id: v.id || "l" + i, nazvanie: v.nazvanie || "", oblozhka: v.oblozhka || "" }; if (v.fajl) { o.fajl = v.fajl; o.w = v.w; o.h = v.h; } else o.ssylka = v.ssylka; return o; });
    return S.rol;
  }
  function rolSig(L) { return JSON.stringify(L.map(function (v) { return [v.id, (v.nazvanie || "").trim(), v.ssylka || (v.fajl ? refOf(v.fajl) : v.tip || ""), v.cov ? "c" + (v.covV || 0) : v.oblozhka ? refOf(v.oblozhka) : ""]; })); }
  function rolCh() { return S.rol ? (rolSig(S.rol) !== rolSig(rolPub()) ? 1 : 0) : 0; }
  function rolFiles() { return (S.rol || []).reduce(function (a, v) { return a + (v.tip === "video" ? 2 : 0) + (v.cov ? 1 : 0); }, 0); }
  // обложка - как фото работы: уменьшаем и впечатываем знак
  function rolCover(file) {
    if (!/^image\//.test(file.type || "image/")) return Promise.reject(new Error("Для обложки нужна картинка - фото или скриншот"));
    return renderPhoto(file).then(function (r) { return r.blob; });
  }
  function rolThumb(v) {
    if (v.cov) return blobUrl("c:" + v.id);
    if (v.tip === "video") return blobUrl("k:" + v.id);
    if (v.oblozhka) return Promise.resolve(v.oblozhka);
    var l = v.ssylka ? vidLink(v.ssylka) : null;
    return Promise.resolve(l && l.thumb ? l.thumb : "");
  }
  function rolLabel(v) { var l = v.ssylka ? vidLink(v.ssylka) : null; return v.tip === "video" || v.fajl ? "Ролик" : l ? l.site : "Видео"; }
  var RCOV = null; // обложка нового видео, пока его не добавили
  function vRol() {
    var L = rolList();
    var h = '<section role="tabpanel"><h1>Лента</h1><p class="lead">Короткие видео внизу главной страницы, под домом: как идёт работа, монтаж, обзор готовой мебели. Лента отдельно от работ - эти видео не попадают в комнаты.</p>' +
      '<ol class="how" style="margin-top:0"><li>Выложите видео в ВК, YouTube или Rutube. Можно с доступом «по ссылке» - тогда его не видно в вашем профиле.</li><li>В приложении нажмите на само видео (чтобы оно открылось), затем «Поделиться» - «Копировать ссылку». Ссылка на пост ВК тоже подойдёт, но тогда на сайте видео откроется в ВК.</li><li>Здесь нажмите «Вставить ссылку», при желании выберите обложку из галереи (например, скриншот из видео) и нажмите «Добавить в ленту».</li><li>Вкладка «Опубликовать» - «Опубликовать на сайт». Через 1-2 минуты видео в ленте.</li></ol>' +
      '<div class="eyebrow">Новое видео</div><div class="card" id="rNew">' +
      '<div class="f"><label for="rLnk">Ссылка на видео</label><div class="lnk-r"><input id="rLnk" type="text" inputmode="url" autocapitalize="off" spellcheck="false" autocomplete="off" placeholder="https://vk.com/video...">' +
      (navigator.clipboard && navigator.clipboard.readText ? '<button type="button" class="btn sm" id="rPaste">Вставить ссылку</button>' : "") + '</div><small id="rSt">' + LNK_TIP + "</small></div>" +
      '<div class="f"><label for="rNm">Подпись</label><input id="rNm" placeholder="Например: монтаж кухни"><small>Можно не писать - будет просто «Видео».</small></div>' +
      '<div class="f"><label>Обложка</label><div class="rl-cov"><div class="m lk" id="rCovB">' + lnkTile("", "", "Обложка") + '</div><div><div class="btns" style="margin-top:0"><span class="btn sm l file">Выбрать из галереи<input type="file" accept="image/*" id="rCov"></span><button type="button" class="btn sm l" id="rCovX" hidden>Убрать</button></div>' +
      '<small>Без обложки на сайте будет тёмная плитка с подписью. У YouTube картинка подставится сама.</small></div></div></div>' +
      '<div class="btns"><button type="button" class="btn" id="rAdd">Добавить в ленту</button></div>' +
      '<p class="note" style="margin-top:18px">Короткий ролик до 30 секунд можно добавить и файлом с телефона: водяной знак впечатается сам, обложкой станет кадр из ролика.' + (videoOk() ? "" : " Этот браузер так не умеет - откройте Мастерскую в <b>Chrome</b> или <b>Safari 15+</b>.") + "</p>" +
      (videoOk() ? '<div class="btns"><span class="btn sm l file">Ролик с телефона<input type="file" accept="video/*" id="rFile"></span></div>' : "") + "</div>" +
      '<div class="eyebrow">В ленте' + (L.length ? " · " + L.length : "") + "</div>" +
      (L.length ? "" : '<p class="mhs">Пока пусто - на сайте ленты не видно. Добавьте первое видео выше.</p>') +
      L.map(function (v, i) {
        var l = v.ssylka ? vidLink(v.ssylka) : null, isNew = !!(v.site || v.tip);
        return '<div class="card rl" data-ri="' + i + '"><div class="rl-row"><div class="m lk rl-c" data-rt>' + lnkTile("", "", rolLabel(v)) + '</div><div class="rl-b">' +
          '<input data-rn value="' + esc(v.nazvanie || "") + '" placeholder="Подпись" aria-label="Подпись">' +
          "<small>" + esc([v.tip === "video" ? "Ролик файлом, " + (v.dur || 0) + " с" : v.fajl ? "Ролик файлом" : l ? (l.post ? "Пост ВК - на сайте откроется в ВК" : l.site) : "Видео", isNew ? "новое - появится после публикации" : "на сайте"].join(" · ")) + "</small>" +
          '<div class="btns"><button type="button" class="btn sm l" data-up' + (i ? "" : " disabled") + '>Выше</button><button type="button" class="btn sm l" data-dn' + (i < L.length - 1 ? "" : " disabled") + ">Ниже</button>" +
          '<span class="btn sm l file">Обложка<input type="file" accept="image/*" data-rc></span><button type="button" class="btn sm l" data-rx>Убрать</button></div></div></div></div>';
      }).join("") + "</section>";
    $("main").innerHTML = h;
    var inp = $("rLnk"), st = $("rSt");
    function chk() {
      var t = inp.value.trim(), l = t ? vidLink(t) : null;
      st.className = t ? (l ? "ok" : "bad") : "";
      st.textContent = lnkMsg(t, l, "Добавить в ленту");
      if (!RCOV) covBox(l && l.thumb ? l.thumb : "");
      return l;
    }
    function covBox(u) { var b = $("rCovB"); if (b) b.innerHTML = lnkTile("", u, "Обложка"); $("rCovX").hidden = !RCOV; }
    inp.oninput = chk;
    inp.onchange = function () { lnkClean(inp, chk()); };
    inp.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); $("rAdd").click(); } };
    if ($("rPaste")) $("rPaste").onclick = function () {
      navigator.clipboard.readText().then(function (t) {
        inp.value = String(t || "").trim(); var l = chk(); lnkClean(inp, l);
        if (!l) toast(!inp.value ? "Буфер пуст - сначала скопируйте ссылку" : /vk\.cc\//i.test(inp.value) ? "Короткая ссылка vk.cc не подходит - скопируйте ссылку из приложения ВК" : "В буфере нет ссылки на видео - откройте видео, «Поделиться» - «Копировать ссылку»", 5000);
      }, function () { toast("Браузер не дал прочитать буфер - вставьте ссылку в поле (нажать и подержать - «Вставить»)", 6000); inp.focus(); });
    };
    if (RCOV) blobUrlOf(RCOV).then(covBox);
    $("rCov").onchange = function () {
      var f = this.files[0]; this.value = ""; if (!f) return;
      rolCover(f).then(function (b) { RCOV = b; return blobUrlOf(b); }).then(covBox, function (e) { toast(e.message || String(e), 5000); });
    };
    $("rCovX").onclick = function () { RCOV = null; chk(); };
    $("rAdd").onclick = function () {
      var l = chk();
      if (!l) { toast(inp.value.trim() ? "Ссылка не распознана" : "Сначала вставьте ссылку на видео"); inp.focus(); return; }
      if (L.some(function (v) { return v.ssylka === l.url; })) { toast("Это видео уже в ленте"); return; }
      var it = { id: "l" + uid(), nazvanie: $("rNm").value.trim(), ssylka: l.url, site: l.site };
      (RCOV ? put("c:" + it.id, RCOV).then(function () { it.cov = true; }) : Promise.resolve()).then(function () {
        RCOV = null; L.unshift(it); save(); vRol(); toast(l.post ? "Пост ВК в ленте - на сайте откроется в ВК. Видно после публикации" : "Видео в ленте - на сайте после публикации", 4000);
      }, function () { toast("Не получилось сохранить обложку - попробуйте ещё раз"); });
    };
    if ($("rFile")) $("rFile").onchange = function () {
      var f = this.files[0]; this.value = ""; if (!f) return;
      if (!/^video\//.test(f.type || "video/")) { toast("Выберите видео"); return; }
      var tmp = [], nm = $("rNm").value.trim();
      addVideo(f, tmp, null, "rabota").then(function () {
        var m = tmp[0]; if (!m) return;
        if (m.st !== "ok") { del("m:" + m.id); del("k:" + m.id); if (m.err && m.err !== "Остановлено") toast(m.err, 6000); return; }
        L.unshift({ id: m.id, nazvanie: nm, tip: "video", ext: m.ext, w: m.w, h: m.h, dur: m.dur, size: m.size });
        save(); if (TAB === "rol") vRol(); toast("Ролик в ленте - на сайте после публикации", 3500);
      });
    };
    [].forEach.call(document.querySelectorAll(".card.rl"), function (card) {
      var i = +card.getAttribute("data-ri"), v = L[i];
      rolThumb(v).then(function (u) { var b = card.querySelector("[data-rt]"); if (b && b.isConnected) b.innerHTML = lnkTile("", u, rolLabel(v) + (u ? "" : " · без обложки")); });
      card.querySelector("[data-rn]").addEventListener("input", function () { v.nazvanie = this.value; save(); });
      card.querySelector("[data-up]").onclick = function () { if (!i) return; L.splice(i - 1, 0, L.splice(i, 1)[0]); save(); vRol(); };
      card.querySelector("[data-dn]").onclick = function () { if (i >= L.length - 1) return; L.splice(i + 1, 0, L.splice(i, 1)[0]); save(); vRol(); };
      card.querySelector("[data-rc]").onchange = function () {
        var f = this.files[0]; this.value = ""; if (!f) return;
        rolCover(f).then(function (b) { return put("c:" + v.id, b); }).then(function () {
          if (URLS["c:" + v.id]) { URL.revokeObjectURL(URLS["c:" + v.id]); delete URLS["c:" + v.id]; }
          v.cov = true; v.covV = (v.covV || 0) + 1; save(); vRol(); toast("Обложка заменится после публикации");
        }, function (e) { toast(e.message || String(e), 5000); });
      };
      card.querySelector("[data-rx]").onclick = function () {
        if (!confirm("Убрать видео" + (v.nazvanie ? " «" + v.nazvanie + "»" : "") + " из ленты?")) return;
        del("m:" + v.id); del("k:" + v.id); del("c:" + v.id);
        L.splice(i, 1); save(); vRol(); toast("Видео уберётся с сайта после публикации");
      };
    });
  }
  var BLOBU = [];
  function blobUrlOf(b) { var u = URL.createObjectURL(b); BLOBU.push(u); if (BLOBU.length > 8) URL.revokeObjectURL(BLOBU.shift()); return Promise.resolve(u); }
  // в правки: обложка и ролик-файл - шифруются (encF), ссылки и уже опубликованное - как есть ("@id")
  function rolOut(v, encF) {
    var nm = (v.nazvanie || "").trim();
    if (v.tip === "video") return encF("m:" + v.id, v).then(function (f) { return (v.cov ? encF("c:" + v.id, v, "obl") : encF("k:" + v.id, v, "kadr")).then(function (k) { return { id: v.id, nazvanie: nm, fajl: f, oblozhka: k, w: v.w, h: v.h }; }); });
    return (v.cov ? encF("c:" + v.id, v, "obl") : Promise.resolve(v.oblozhka ? refOf(v.oblozhka) : "")).then(function (k) {
      return v.ssylka ? { id: v.id, nazvanie: nm, ssylka: v.ssylka, oblozhka: k } : { id: v.id, nazvanie: nm, fajl: refOf(v.fajl), oblozhka: k, w: v.w, h: v.h };
    });
  }

  // ---------- Шрифты ----------
  function shrPub() { return SL().shrift || {}; }
  function shrVal(a) { return (S.shrift && S.shrift[a]) || shrPub()[a] || "klassika"; }
  function shriftCh() { return !!S.shrift && ["titul", "kartochki"].some(function (a) { return (S.shrift[a] || "klassika") !== (shrPub()[a] || "klassika"); }); }
  function vShrift() {
    var FS = window.D2Shrift;
    if (!FS) { $("main").innerHTML = '<section role="tabpanel"><h1>Шрифты</h1><p class="lead">Не загрузился список шрифтов. Обновите страницу.</p></section>'; return; }
    FS.face();
    var w0 = (D.raboty || [])[0] || {};
    var AR = [
      ["titul", "Титульная страница", "Заставка, дом с комнатами, меню и разделы.", M0.imya || "Fактура и Fорма", "Мебель на заказ: кухни, шкафы, гардеробные"],
      ["kartochki", "Карточки работ", "Комната с работами и экран работы: название, описание, рассказ.", w0.nazvanie || "Кухня с подсветкой цоколя", "Корпус ЛДСП, фасады МДФ в плёнке. Подсветка цоколя - как ночной свет."]
    ];
    $("main").innerHTML = '<section role="tabpanel"><h1>Шрифты</h1><p class="lead">Выберите пару шрифтов: для заголовков и для текста. Все шрифты строгие, с русскими буквами. На витрине они поменяются после публикации.</p>' +
      AR.map(function (a) {
        var cur = shrVal(a[0]);
        return '<div class="eyebrow">' + a[1] + '</div><p class="mhs" style="margin:-6px 0 12px">' + a[2] + '</p><div class="shr" role="group" aria-label="' + a[1] + '">' + FS.LIST.map(function (x) {
          return '<button type="button" data-a="' + a[0] + '" data-id="' + x.id + '" aria-pressed="' + (cur === x.id) + '"><span class="sh-h" style="font-family:' + esc(x.head) + '">' + esc(a[3]) + '</span>' +
            '<span class="sh-t" style="font-family:' + esc(x.text) + '">' + esc(a[4]) + '</span><span class="sh-n"><b>' + esc(x.nazvanie) + "</b> " + esc(x.opis) + "</span></button>";
        }).join("") + "</div>";
      }).join("") + "</section>";
    [].forEach.call(document.querySelectorAll(".shr button"), function (b) { b.onclick = function () {
      S.shrift = { titul: shrVal("titul"), kartochki: shrVal("kartochki") };
      S.shrift[b.getAttribute("data-a")] = b.getAttribute("data-id");
      if (!shriftCh()) delete S.shrift;
      save();
      [].forEach.call(document.querySelectorAll('.shr button[data-a="' + b.getAttribute("data-a") + '"]'), function (x) { x.setAttribute("aria-pressed", x === b); });
    }; });
  }

  // ---------- Цены быстрого расчёта ----------
  // Черновик S.kalk - полный набор цен (как KalkCeny.conf), опубликованные - D.kalk (слой правок уже подмешан).
  function KC() { return window.KalkCeny; }
  function kalkOut(c) { // только то, что хранится в правках
    var o = { v: 1, primerno: !!c.primerno, vkl: c.vkl !== false, razbros: c.razbros, montazh: c.montazh, skryt: (c.skryt || []).slice() };
    ["izd", "fasad", "dver", "furn", "stol", "fartuk", "k", "sht"].forEach(function (g) { o[g] = Object.assign({}, c[g]); });
    return o;
  }
  function kalkPub() { return kalkOut(KC().conf(D)); }
  function kalkCur() { return S.kalk ? KC().conf({ valyuta: D.valyuta, kalk: S.kalk }) : KC().conf(D); }
  function kalkCh() { return !!S.kalk && !!KC() && JSON.stringify(kalkOut(KC().conf({ valyuta: D.valyuta, kalk: S.kalk }))) !== JSON.stringify(kalkPub()); }
  function vCeny() {
    var K = KC();
    if (!K) { $("main").innerHTML = '<section role="tabpanel"><h1>Цены</h1><p class="lead">Не загрузился расчёт. Обновите страницу.</p></section>'; return; }
    var c = kalkCur(), sym = K.cur(D);
    var h = '<section role="tabpanel"><h1>Цены</h1><p class="lead">Клиент на витрине может сам прикинуть стоимость: выбирает мебель, размеры, фасады и фурнитуру - и видит вилку «от - до». Здесь - ваши цены для этого расчёта. Ставьте средние, как вы обычно считаете: клиенту честно написано, что это предварительно, а точная цена - после замера.</p>' +
      '<p class="note" style="margin-top:-6px">Расчёт пока пробный: клиенты видят его только по ссылке <a href="../proba/">пробного входа</a>. <a href="../raschet/" target="_blank" rel="noopener">Открыть расчёт</a> - там опубликованные цены, ваши правки появятся после публикации.</p>' +
      (c.primerno ? '<div class="card" id="cnPrim" style="border-color:var(--kr-line2)"><b style="font-weight:500">Сейчас стоят примерные цены</b><p class="mhs" style="margin-top:6px;color:var(--muted)">Это средние цены по Краснодару, а не ваши. Поменяйте хотя бы цены изделий - и после публикации клиент перестанет видеть пометку «цены примерные».</p></div>' : "") +
      '<div class="card"><div class="cn" style="border:0;padding:0"><span><b>Показывать расчёт клиентам</b><small>Выключите - и кнопки расчёта пропадут с витрины</small></span><span class="in"><input type="checkbox" id="cnVkl" style="width:22px;height:22px;accent-color:var(--ink)"' + (c.vkl !== false ? " checked" : "") + "></span></div></div>" +
      '<div class="eyebrow">Как посчитается</div><div class="card"><ul class="cn-ex" id="cnEx"></ul></div>';
    K.SCHEMA.forEach(function (g) {
      h += '<div class="eyebrow">' + esc(g.zag) + "</div>" + (g.opis ? '<p class="mhs" style="margin:-6px 0 12px;color:var(--muted);font-size:13.5px">' + esc(g.opis) + "</p>" : "") + '<div class="card">';
      g.rows.forEach(function (r) {
        var v = K.get(c, r.k), off = r.izd && c.skryt.indexOf(r.izd) >= 0;
        h += '<div class="cn' + (off ? " off" : "") + '"><span><b>' + esc(r.nazv) + "</b>" + (r.hint ? "<small>" + esc(r.hint) + "</small>" : "") +
          (r.izd ? '<label class="chk"><input type="checkbox" data-izd="' + r.izd + '"' + (off ? "" : " checked") + "> делаю такое</label>" : "") + "</span>" +
          '<span class="in"><input ' + (r.ed === "%" ? 'type="number" step="1"' : 'type="text" inputmode="numeric"') + ' data-ck="' + r.k + '" value="' + esc(r.ed === "%" ? v : fmtR(v)) + '" aria-label="' + esc(r.nazv) + '"><span>' + (r.ed === "%" ? "%" : esc(sym + (r.za ? " " + r.za : ""))) + "</span></span></div>";
      });
      h += "</div>";
    });
    h += '<div class="btns"><button type="button" class="btn l" id="cnDef">Вернуть примерные цены</button></div></section>';
    $("main").innerHTML = h;
    ex();
    function own() { if (!S.kalk) S.kalk = kalkOut(kalkCur()); return S.kalk; }
    function done() { if (!kalkCh()) delete S.kalk; save(); ex(); var pr = $("cnPrim"); if (pr) pr.hidden = !kalkCur().primerno; }
    [].forEach.call(document.querySelectorAll("[data-ck]"), function (inp) {
      inp.oninput = function () {
        var raw = String(inp.value).replace(/\s/g, "").replace(",", "."), n = parseFloat(raw);
        if (!isFinite(n)) return;
        var o = own(); K.set(o, inp.getAttribute("data-ck"), n); o.primerno = false; done();
      };
      inp.onblur = function () { var v = K.get(kalkCur(), inp.getAttribute("data-ck")); inp.value = inp.type === "number" ? v : fmtR(v); };
    });
    [].forEach.call(document.querySelectorAll("[data-izd]"), function (cb) {
      cb.onchange = function () {
        var o = own(), id = cb.getAttribute("data-izd"); o.skryt = (o.skryt || []).filter(function (x) { return x !== id; });
        if (!cb.checked) o.skryt.push(id);
        cb.closest(".cn").classList.toggle("off", !cb.checked); done();
      };
    });
    $("cnVkl").onchange = function () { own().vkl = this.checked; done(); toast(this.checked ? "Расчёт будет виден клиентам после публикации" : "Кнопки расчёта пропадут после публикации"); };
    $("cnDef").onclick = function () {
      if (!confirm("Вернуть примерные цены вместо ваших? Это можно поменять снова в любой момент.")) return;
      var d = K.defaults(D); d.vkl = kalkCur().vkl; S.kalk = kalkOut(d); done(); vCeny();
    };
  }
  function fmtR(v) { return String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function ex() {
    var K = KC(), c = kalkCur(), sym = K.cur(D), box = $("cnEx"); if (!box) return;
    var L = [
      ["Кухня угловая 3 + 2 м, МДФ в плёнке, с доводчиками", K.novoe("kuhnya")],
      ["Шкаф-купе 2,4 x 2,6 м, зеркальные двери", K.novoe("kupe")],
      ["Гардеробная 4 м, открытая", K.novoe("garderob")],
      ["Прихожая 1,8 м, МДФ в плёнке", K.novoe("prihozhaya")]
    ];
    box.innerHTML = L.filter(function (x) { return c.skryt.indexOf(x[1].iz) < 0; }).map(function (x) { var r = K.schet(x[1], c); return "<li><span>" + esc(x[0]) + "</span><span>" + esc(K.vilka(r.lo, r.hi, sym)) + "</span></li>"; }).join("") || "<li><span>Все изделия выключены</span><span></span></li>";
  }

  // ---------- Водяной знак ----------
  var PV = null; // картинка для предпросмотра
  // фон предпросмотра: своё фото мастера из черновика (оригинал, без знака) или нарисованный образец.
  // Фото с витрины не берём: на многих уже впечатана надпись мастера, и в предпросмотре она путает.
  function pvImage() {
    if (PV) return Promise.resolve(PV);
    var own = null; S.novye.concat(S.k).some(function (w) { return (w.media || []).some(function (m) { if (m.st === "ok" && m.tip === "foto") { own = m.id; return true; } return false; }); });
    var sample = function () { PV = pvSample(); return PV; };
    if (!own) return Promise.resolve(sample());
    return get("o:" + own).then(function (b) {
      if (!b) return sample();
      return new Promise(function (ok) {
        var u = URL.createObjectURL(b), im = new Image();
        im.onload = function () { PV = im; ok(im); }; im.onerror = function () { ok(sample()); }; im.src = u;
      });
    }, sample);
  }
  // нейтральный образец: стена, пол и шкаф - чтобы было видно, где и какого размера ляжет знак
  function pvSample() {
    var c = document.createElement("canvas"); c.width = 1200; c.height = 900; var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, "#d9d3c8"); g.addColorStop(1, "#bfb7aa"); x.fillStyle = g; x.fillRect(0, 0, 1200, 620);
    g = x.createLinearGradient(0, 620, 0, 900); g.addColorStop(0, "#8f7458"); g.addColorStop(1, "#6b5540"); x.fillStyle = g; x.fillRect(0, 620, 1200, 280);
    x.fillStyle = "#3f4a5c"; x.fillRect(180, 90, 840, 220); x.fillRect(180, 400, 840, 230);   // верхние и нижние шкафы
    x.fillStyle = "#c79a64"; x.fillRect(160, 380, 880, 26);                                    // столешница
    x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 3;
    for (var i = 1; i < 4; i++) { x.beginPath(); x.moveTo(180 + i * 210, 90); x.lineTo(180 + i * 210, 310); x.moveTo(180 + i * 210, 410); x.lineTo(180 + i * 210, 630); x.stroke(); }
    x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(180, 630, 840, 12);
    return c;
  }
  function vZnak() {
    if (PV && PV.src) URL.revokeObjectURL(PV.src); PV = null; // фото могли добавить - берём заново
    var Z = S.znak, POS = [["vl", "вверху слева"], ["vc", "вверху"], ["vp", "вверху справа"], ["cl", "слева"], ["cc", "в центре"], ["cp", "справа"], ["nl", "внизу слева"], ["nc", "внизу"], ["np", "внизу справа"]];
    $("main").innerHTML = '<section role="tabpanel"><h1>Водяной знак</h1><p class="lead">Впечатывается в новые фото и видео, которые вы добавляете во вкладке «Работы». Защищает от того, чтобы ваши работы выдавали за свои.</p><p class="note">Название на витрине здесь не меняется - оно во вкладке «О мастере», поле «Название». Уже выложенные фото тоже остаются как были.</p>' +
      '<div class="wm-grid"><div class="wm-pv"><div class="pv"><canvas id="pvC" width="1200" height="900"></canvas></div><p class="note">Так знак ляжет на фото. На видео - так же, в каждом кадре.</p></div><div>' +
      '<div class="eyebrow" style="margin-top:0">Что ставить</div><div class="seg" id="zChto">' + [["oba", "Знак и надпись"], ["logo", "Только знак"], ["tekst", "Только надпись"]].map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (Z.chto === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div>" +
      '<div class="f" style="margin-top:12px"><label>Надпись</label><input id="zTekst" value="' + esc(Z.tekst) + '"></div>' +
      '<div class="eyebrow">Где</div><div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap"><div class="pos" id="zPos">' + POS.map(function (p) { return '<button type="button" data-v="' + p[0] + '" aria-label="' + p[1] + '" aria-pressed="' + (Z.pos === p[0]) + '"></button>'; }).join("") + "</div>" +
      '<div class="seg"><button type="button" id="zUzor" aria-pressed="' + (Z.pos === "uzor") + '">Узор по всему фото</button></div></div>' +
      '<div class="eyebrow">Размер</div><div class="rng"><input type="range" id="zR" min="5" max="40" step="1" value="' + Z.razmer + '"><output id="zRo">' + Z.razmer + "%</output></div>" +
      '<div class="eyebrow">Прозрачность</div><div class="rng"><input type="range" id="zP" min="10" max="100" step="5" value="' + Z.prozr + '"><output id="zPo">' + Z.prozr + "%</output></div>" +
      '<div class="eyebrow">Цвет</div><div class="seg" id="zCv"><button type="button" data-v="#ffffff" aria-pressed="' + (Z.cvet === "#ffffff") + '">Белый</button><button type="button" data-v="#1d1c1a" aria-pressed="' + (Z.cvet === "#1d1c1a") + '">Тёмный</button></div>' +
      '<div id="zRe"></div></div></div></section>';
    function redraw() {
      pvImage().then(function (im) {
        var c = $("pvC"); if (!c) return;
        var w = im ? (im.naturalWidth || im.width) : 1200, h = im ? (im.naturalHeight || im.height) : 900, s = fit(w, h, 1400);
        c.width = s.w; c.height = s.h; var x = c.getContext("2d");
        if (im) x.drawImage(im, 0, 0, s.w, s.h);
        return Promise.all([logoImg(), fontsReady()]).then(function (a) { drawWM(x, s.w, s.h, S.znak, a[0]); });
      });
      var old = 0; S.novye.concat(S.k).forEach(function (w) { (w.media || []).forEach(function (m) { if (m.st === "ok" && m.tip === "foto" && m.znak !== sig()) old++; }); });
      $("zRe").innerHTML = old ? '<p class="note">Уже добавлено ' + old + " " + plural(old, ["фото", "фото", "фото"]) + ' со старым знаком.</p><button type="button" class="btn l sm" id="zReB">Наложить новый знак на них</button>' : "";
      if ($("zReB")) $("zReB").onclick = rewm;
    }
    function set(k, v) { S.znak[k] = v; S.znakEd = true; if (k === "cvet") logoImgP = null; save(); redraw(); }
    function seg(id, k) { var g = $(id); g.onclick = function (e) { var b = e.target.closest("button[data-v]"); if (!b) return; [].forEach.call(g.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x === b); }); if (k === "pos") $("zUzor").setAttribute("aria-pressed", "false"); set(k, b.getAttribute("data-v")); }; }
    seg("zChto", "chto"); seg("zPos", "pos"); seg("zCv", "cvet");
    $("zUzor").onclick = function () { [].forEach.call($("zPos").querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", "false"); }); this.setAttribute("aria-pressed", "true"); set("pos", "uzor"); };
    $("zTekst").oninput = function () { S.znak.tekst = this.value; S.znakEd = true; save(); redraw(); };
    $("zR").oninput = function () { $("zRo").textContent = this.value + "%"; set("razmer", +this.value); };
    $("zP").oninput = function () { $("zPo").textContent = this.value + "%"; set("prozr", +this.value); };
    redraw();
  }
  function rewm() {
    var L = []; S.novye.concat(S.k).forEach(function (w) { (w.media || []).forEach(function (m) { if (m.st === "ok" && m.tip === "foto" && m.znak !== sig()) L.push(m); }); });
    var i = 0; $("busy").hidden = false; $("busyT").textContent = "Новый знак на фото"; $("busyX").hidden = true;
    (function next() {
      if (i >= L.length) { $("busy").hidden = true; $("busyX").hidden = false; save(); toast("Готово"); vZnak(); return; }
      var m = L[i++]; $("busyP").style.width = (i / L.length * 100) + "%"; $("busyS").textContent = i + " из " + L.length;
      get("o:" + m.id).then(function (o) { if (!o) return; return renderPhoto(o).then(function (r) { return put("m:" + m.id, r.blob).then(function () { m.znak = sig(); if (URLS["m:" + m.id]) { URL.revokeObjectURL(URLS["m:" + m.id]); delete URLS["m:" + m.id]; } }); }); })
        .catch(function () {}).then(next);
    })();
  }

  // ---------- Фон первого экрана ----------
  // Подборка (видео из данных витрины), своё видео (для телефона и/или компьютера) или одно фото работы.
  // Своё видео перекодируется на холсте: первые FON_SEK секунд, без звука, длинная сторона до 1280 px - чтобы
  // витрина открывалась быстро. Начинается всегда с первого кадра (он же картинка, пока видео грузится).
  // Черновик: S.fon = { tip: "podborka" | "video" | "foto", t, w (ролики для телефона и компьютера), rabota, foto, znak }.
  var FON_SEK = 20;
  function fonCur() { var F = (window.KR_SLOJ || {}).fon; return F && F.tip ? F : { tip: "podborka" }; }
  function okm(m) { return m && m.st === "ok" ? m : null; }
  function fonVids(all) { var F = S.fon; if (!F) return []; return [F.t, F.w].filter(function (m) { return m && (all || m.st === "ok"); }); }
  function fonCh() {
    var F = S.fon, C = fonCur(); if (!F) return false;
    if (F.tip === "podborka") return C.tip !== "podborka";
    if (F.tip === "foto") return !!F.rabota && !(C.tip === "foto" && C.rabota === F.rabota && (C.foto | 0) === (F.foto | 0));
    if (F.tip === "video") return fonVids().length > 0;
    return false;
  }
  function fonName(F) { return !F || F.tip === "podborka" ? "подборка мастерской" : F.tip === "foto" ? "фото работы «" + (wTitle(F.rabota) || "работа") + "»" : "своё видео"; }
  // encFn(ролик) -> { f, k }: файл и первый кадр (зашифрованные "@id" или пути foto/... в пакете)
  function fonOut(encFn) {
    if (!fonCh()) return Promise.resolve(undefined);
    var F = S.fon;
    if (F.tip === "podborka") return Promise.resolve(null);
    if (F.tip === "foto") return Promise.resolve({ tip: "foto", rabota: F.rabota, foto: F.foto | 0 });
    var t = okm(F.t), w = okm(F.w);
    return (t ? encFn(t) : Promise.resolve(null)).then(function (T) {
      return (w ? encFn(w) : Promise.resolve(null)).then(function (W) {
        var o = { tip: "video" };
        if (W) { o.video = W.f; if (W.k) o.kadr = W.k; }
        if (T) { o.video_tel = T.f; if (T.k) o.kadr_tel = T.k; }
        return o;
      });
    });
  }
  function recFon(file, slot) {
    if (!videoOk()) { toast("Этот браузер не умеет готовить видео. Откройте Мастерскую в Chrome или Safari 15+", 5000); return; }
    var F = S.fon, old = F[slot];
    if (old) { del("m:" + old.id); del("k:" + old.id); }
    var it = F[slot] = { id: uid(), st: "work" }; save(); vFon();
    var v = document.createElement("video"), src = URL.createObjectURL(file), stop = false, done = false;
    v.src = src; v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("muted", ""); v.preload = "auto";
    function fin(e) {
      if (done) return; done = true;
      $("busy").hidden = true; REC = null;
      try { v.pause(); } catch (x) {}
      URL.revokeObjectURL(src);
      if (e) { it.st = "err"; it.err = e.message || String(e); }
      save(); if (TAB === "fon") vFon();
    }
    v.onerror = function () { fin(new Error("Не получилось открыть видео: формат не поддерживается этим браузером")); };
    v.onloadedmetadata = function () {
      var dur = isFinite(v.duration) && v.duration > 0 ? v.duration : FON_SEK, len = Math.min(FON_SEK, dur), znak = !!F.znak;
      Promise.all([znak ? logoImg() : null, znak ? fontsReady() : null]).then(function (a) {
        var s = fit(v.videoWidth || 720, v.videoHeight || 1280, 1280), c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
        var x = c.getContext("2d"), logo = a[0], mime = recMime();
        var rec = new MediaRecorder(c.captureStream(30), { mimeType: mime, videoBitsPerSecond: 1.8e6 });
        var parts = [], kadr = null, ended = false;
        rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
        rec.onstop = function () {
          if (stop) { if (F[slot] === it) delete F[slot]; fin(); toast("Остановлено"); return; }
          var type = (mime.split(";")[0]) || "video/webm", blob = new Blob(parts, { type: type });
          it.ext = /mp4/.test(type) ? "mp4" : "webm"; it.w = s.w; it.h = s.h; it.dur = Math.round(len); it.size = blob.size;
          put("m:" + it.id, blob).then(function () { return put("k:" + it.id, kadr && kadr !== "wait" ? kadr : new Blob()); })
            .then(function () { it.st = "ok"; fin(); toast("Видео для фона готово"); }, fin);
        };
        function end() { if (ended) return; ended = true; try { v.pause(); } catch (e) {} setTimeout(function () { if (rec.state !== "inactive") rec.stop(); }, 150); }
        function paint() {
          x.drawImage(v, 0, 0, s.w, s.h); if (znak) drawWM(x, s.w, s.h, S.znak, logo);
          if (!kadr) { kadr = "wait"; c.toBlob(function (b) { kadr = b; }, "image/jpeg", .85); } // первый кадр - картинка, пока видео грузится
          $("busyP").style.width = (Math.min(1, v.currentTime / len) * 100).toFixed(1) + "%";
          if (v.currentTime >= len) end();
        }
        var useRVFC = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
        function loop() { if (ended || stop) return; paint(); if (ended) return; if (useRVFC) v.requestVideoFrameCallback(loop); else requestAnimationFrame(loop); }
        v.onended = function () { if (!ended) { paint(); end(); } };
        REC = { stop: function () { stop = true; try { v.pause(); } catch (e) {} if (rec.state !== "inactive") rec.stop(); else fin(); } };
        $("busyT").textContent = "Видео для фона"; $("busyP").style.width = "0"; $("busy").hidden = false; $("busyX").hidden = false;
        $("busyS").textContent = "Готовлю первые " + Math.round(len) + " с ролика, без звука. Это занимает столько же времени. Не сворачивайте страницу и не гасите экран.";
        rec.start(1000);
        var pl = v.play();
        if (pl && pl.then) pl.then(loop).catch(function (e) { stop = true; if (F[slot] === it) delete F[slot]; try { rec.stop(); } catch (x) {} fin(new Error("Браузер не дал проиграть ролик: " + (e.message || e))); });
        else loop();
      }).catch(function (e) { fin(e); });
    };
  }
  // ---------- помощь: как пользоваться (текст - pomosh.js) ----------
  function vPomosh() {
    var P = window.KrPomosh;
    $("main").innerHTML = '<section role="tabpanel" class="hp"><h1>Как пользоваться</h1><p class="lead">По шагам: от входа до того, как правка появится на сайте. Возвращайтесь сюда, когда нужно.</p>' +
      (P ? P.html() : '<p class="note">Инструкция не загрузилась. Обновите страницу.</p>') + "</section>";
    [].forEach.call(document.querySelectorAll(".hp-toc a"), function (a) { a.onclick = function (e) { e.preventDefault(); var t = document.querySelector(a.getAttribute("href")); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }; });
  }
  function vFon() {
    var C = fonCur(), F = S.fon || { tip: C.tip }, tip = F.tip, DF = D.fon || {};
    var TIPS = [["podborka", "Подборка"], ["video", "Своё видео"], ["foto", "Фото работы"]];
    var h = '<section role="tabpanel"><h1>Фон</h1><p class="lead">Что видно за домом на первом экране витрины. Начинается всегда с первого кадра - он же виден, пока видео загружается.</p>' +
      '<p class="note">Сейчас на витрине: <b>' + esc(fonName(C)) + "</b>." + (fonCh() ? "<br>После публикации: <b>" + esc(fonName(S.fon)) + "</b>." : "") + "</p>" +
      '<div class="seg" id="fTip">' + TIPS.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (tip === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div>";
    if (tip === "podborka") {
      var pk = C.tip === "podborka" ? (DF.kadr_tel || DF.kadr) : "";
      h += '<div class="card" style="margin-top:16px"><p>Короткий ролик из ваших работ с подсветкой: кухня, ванная с зеркалом, гостиная. Начинается с кухни с подсветкой.</p>' +
        (pk ? '<div class="fon-cur" style="background-image:url(&quot;' + esc(pk) + '&quot;)"></div>' : "") + "</div>";
    } else if (tip === "video") {
      function slot(k, nm, cls) {
        var m = F[k], st = !m ? "Нет видео" : m.st === "work" ? "Готовлю видео..." : m.st === "err" ? esc(m.err || "Ошибка") : m.dur + " с, " + Math.round((m.size || 0) / 1048576 * 10) / 10 + " МБ";
        return '<div class="fon-s"><div class="f"><label>' + nm + '</label></div><div class="bx ' + cls + (m && m.st === "err" ? " err" : "") + '" data-bx="' + k + '"><span>' + st + "</span></div>" +
          '<div class="btns" style="margin-top:0"><span class="btn sm file">' + (m ? "Заменить" : "Выбрать видео") + '<input type="file" accept="video/*" data-fv="' + k + '"></span>' +
          (m && m.st !== "work" ? '<button type="button" class="btn l sm" data-fx="' + k + '">Убрать</button>' : "") + "</div>" + (m && m.st === "ok" ? '<small class="was">' + st + "</small>" : "") + "</div>";
      }
      h += (videoOk() ? "" : '<p class="note">Этот браузер не умеет готовить видео. Откройте Мастерскую в <b>Chrome</b> или <b>Safari 15+</b>.</p>') +
        (C.tip === "video" && !fonVids(true).length ? '<p class="note">Сейчас на витрине ваше видео. Чтобы заменить - выберите новое.</p>' : "") +
        '<div class="card" style="margin-top:16px"><div class="fon-g">' + slot("t", "Для телефона", "t") + slot("w", "Для компьютера", "w") + "</div>" +
        '<label class="chk"><input type="checkbox" id="fZn"' + (F.znak ? " checked" : "") + "> Водяной знак на фоне (как во вкладке «Знак»)</label>" +
        '<p class="note">Хватит и одного ролика - тогда он пойдёт и на телефон, и на компьютер. Для телефона лучше снимать вертикально, для компьютера - горизонтально. ' +
        "Красивее всего медленный плавный проход по работе с подсветкой, без резких поворотов и крупных планов. Берутся первые " + FON_SEK + " секунд - лишнее обрежьте в галерее телефона.</p></div>";
    } else {
      var ph = []; (D.raboty || []).forEach(function (w) { (w.foto || []).slice(0, 4).forEach(function (f, i) { if (f && f.src) ph.push({ r: w.id, i: i, src: f.src, t: w.nazvanie }); }); });
      h += '<div class="card" style="margin-top:16px"><p style="margin-bottom:12px">Фото стоит неподвижно, без видео. Подойдёт широкий кадр всей комнаты.</p><div class="fon-pick" id="fPick">' +
        ph.map(function (p) { return '<button type="button" data-r="' + esc(p.r) + '" data-i="' + p.i + '" aria-pressed="' + (F.rabota === p.r && (F.foto | 0) === p.i) + '" aria-label="' + esc(p.t) + '"><img src="' + esc(p.src) + '" alt="" loading="lazy" decoding="async"></button>'; }).join("") +
        "</div>" + (ph.length ? "" : '<p class="note">На витрине пока нет фото работ.</p>') + "</div>";
    }
    if (S.fon) h += '<div class="btns"><button type="button" class="btn l sm" id="fUndo">Оставить как на витрине</button></div>';
    $("main").innerHTML = h + "</section>";
    function own() { if (!S.fon) S.fon = { tip: tip }; return S.fon; }
    $("fTip").onclick = function (e) {
      var b = e.target.closest("button[data-v]"); if (!b) return;
      S.fon = S.fon || {}; S.fon.tip = b.getAttribute("data-v");
      if (S.fon.tip === "foto" && !S.fon.rabota && C.tip === "foto") { S.fon.rabota = C.rabota; S.fon.foto = C.foto | 0; }
      save(); vFon();
    };
    if ($("fUndo")) $("fUndo").onclick = function () { fonVids(true).forEach(function (m) { del("m:" + m.id); del("k:" + m.id); }); delete S.fon; save(); vFon(); };
    if ($("fZn")) $("fZn").onchange = function () { own().znak = this.checked; save(); if (fonVids(true).length) toast("Знак ляжет на видео, выбранное после этого"); };
    [].forEach.call(document.querySelectorAll("[data-fv]"), function (inp) { inp.onchange = function () { var f = inp.files && inp.files[0]; inp.value = ""; if (f) { own(); recFon(f, inp.getAttribute("data-fv")); } }; });
    [].forEach.call(document.querySelectorAll("[data-fx]"), function (b) { b.onclick = function () { var k = b.getAttribute("data-fx"), m = S.fon[k]; if (m) { del("m:" + m.id); del("k:" + m.id); } delete S.fon[k]; save(); vFon(); }; });
    [].forEach.call(document.querySelectorAll("[data-bx]"), function (bx) {
      var m = S.fon && S.fon[bx.getAttribute("data-bx")]; if (!okm(m)) return;
      Promise.all([blobUrl("m:" + m.id), blobUrl("k:" + m.id)]).then(function (u) {
        if (!bx.isConnected || !u[0]) return;
        bx.innerHTML = '<video muted loop playsinline autoplay preload="auto"' + (u[1] ? ' poster="' + u[1] + '"' : "") + ' src="' + u[0] + '"></video>';
        var vv = bx.firstChild; vv.muted = true; var pp = vv.play(); if (pp && pp.catch) pp.catch(function () {});
      });
    });
    if ($("fPick")) $("fPick").onclick = function (e) {
      var b = e.target.closest("button[data-r]"); if (!b) return;
      own().rabota = b.getAttribute("data-r"); S.fon.foto = +b.getAttribute("data-i"); save(); vFon();
    };
  }

  // ---------- голос и вставка у полей ----------
  // "Надиктовать" - распознавание речи браузера (Chrome, Edge, Safari; в Firefox нет - кнопки не будет).
  // Распознаём по фразе (continuous=false) и сами перезапускаем, пока не нажали "Стоп": на Android
  // непрерывный режим повторяет одни и те же слова. Слова "точка", "запятая", "новая строка" превращаются в знаки.
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, DICT = null;
  var IC_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
  var IC_PASTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="6" y="4" width="12" height="17" rx="1.5"/><path d="M9 4V3h6v1M9.5 10h5M9.5 13.5h5M9.5 17h3"/></svg>';
  function voiceUp(root) {
    [].forEach.call(root.querySelectorAll("textarea, input[data-voice]"), function (f) {
      var n = f.nextElementSibling; if (n && n.classList.contains("vt")) return;
      var d = document.createElement("div"); d.className = "vt";
      d.innerHTML = (SR ? '<button type="button" data-mic>' + IC_MIC + "<span>Надиктовать</span></button>" : "") +
        '<button type="button" data-paste>' + IC_PASTE + '<span>Вставить</span></button><div class="live" aria-live="polite"></div>';
      f.insertAdjacentElement("afterend", d);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".vt button"); if (!b) return;
    var f = b.parentNode.previousElementSibling; if (!f) return;
    if (b.hasAttribute("data-mic")) dictate(f, b); else paste(f);
  });
  function tidy(t, one) {
    t = " " + String(t || "").replace(/\s+/g, " ").trim() + " ";
    [[/ (запятая) /gi, ", "], [/ (точка) /gi, ". "], [/ (вопросительный знак) /gi, "? "], [/ (восклицательный знак) /gi, "! "],
     [/ (двоеточие) /gi, ": "], [/ (тире) /gi, " - "], [/ (новая строка|с новой строки|новый абзац|абзац) /gi, one ? " " : "\n"]].forEach(function (r) { t = t.replace(r[0], r[1]).replace(r[0], r[1]); });
    t = t.replace(/[ \t]+/g, " ").replace(/ ([,.!?:])/g, "$1").replace(/ *\n */g, "\n").trim();
    return t.replace(/([.!?]\s+|\n)([а-яёa-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  function addText(f, t) {
    if (!t) return;
    var v = f.value, one = f.tagName !== "TEXTAREA";
    if (!v.trim() || /[.!?]\s*$|\n$/.test(v)) t = t.charAt(0).toUpperCase() + t.slice(1);
    f.value = v + (!v || /\s$/.test(v) || /^[,.!?:]/.test(t) ? "" : " ") + (one ? t.replace(/\n+/g, " ") : t);
    f.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function dictate(f, b) {
    if (DICT) { var same = DICT.b === b; DICT.stop(); if (same) return; }
    var live = b.parentNode.querySelector(".live"), lab = b.querySelector("span"), quiet = 0;
    var st = { b: b, on: true, stop: function () { st.on = false; try { st.r.abort(); } catch (e) {} done(); } };
    function done() { b.classList.remove("on"); lab.textContent = "Надиктовать"; live.textContent = ""; if (DICT === st) DICT = null; }
    function run() {
      var r = new SR(); st.r = r; r.lang = "ru-RU"; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;
      r.onresult = function (e) {
        var mid = ""; quiet = 0;
        for (var i = e.resultIndex; i < e.results.length; i++) { var x = e.results[i]; if (x.isFinal) addText(f, tidy(x[0].transcript, f.tagName !== "TEXTAREA")); else mid += x[0].transcript; }
        live.textContent = mid ? "… " + mid : "Слушаю…";
      };
      r.onerror = function (e) {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") { st.on = false; toast("Нет доступа к микрофону - разрешите его для этого сайта в настройках браузера", 5000); }
        else if (e.error === "no-speech") { if (++quiet >= 2) { st.on = false; toast("Не слышно речи - нажмите «Надиктовать» ещё раз"); } }
        else if (e.error === "network") { st.on = false; toast("Распознаванию нужен интернет - проверьте связь"); }
        else if (e.error !== "aborted") { st.on = false; toast("Голос не сработал (" + e.error + ")"); }
      };
      r.onend = function () { if (st.on && DICT === st) { try { run(); } catch (e) { done(); } } else done(); };
      r.start();
    }
    DICT = st; b.classList.add("on"); lab.textContent = "Стоп"; live.textContent = "Слушаю… говорите, потом нажмите «Стоп»";
    try { run(); } catch (e) { st.on = false; done(); toast("Не удалось включить микрофон"); }
  }
  function paste(f) {
    function manual() { f.focus(); toast("Нажмите в поле и удерживайте палец (или правый клик) - выберите «Вставить»", 5000); }
    if (!navigator.clipboard || !navigator.clipboard.readText) return manual();
    navigator.clipboard.readText().then(function (t) {
      t = String(t || "").trim();
      if (!t) { toast("В буфере нет текста - сначала скопируйте его"); return; }
      var had = !!f.value.trim();
      if (had) f.value = f.value.replace(/\s+$/, "") + (f.tagName === "TEXTAREA" ? "\n" : " ");
      f.value += f.tagName === "TEXTAREA" ? t : t.replace(/\s*\n\s*/g, " ");
      f.dispatchEvent(new Event("input", { bubbles: true }));
      toast(had ? "Текст добавлен в конец поля" : "Текст вставлен");
    }, manual);
  }

  // ---------- Опубликовать ----------
  function changes() {
    var nm = 0, nv = 0, nl = 0;
    S.novye.concat(S.k).forEach(function (w) { (w.media || []).forEach(function (m) { if (m.st !== "ok") return; if (m.tip === "ssylka") nl++; else if (m.tip === "video") nv++; else nm++; }); });
    return { m: Object.keys(S.master).length, k: Object.keys(S.kontakty).length, logo: !!S.logo, foto: nm, video: nv, ssylki: nl,
      udalV: S.k.reduce(function (a, w) { return a + (w.udalitW ? 0 : (w.udalitV || []).length); }, 0),
      raboty: S.novye.filter(function (w) { return (w.media || []).some(function (m) { return m.st === "ok"; }) || w.nazvanie || w.rasskaz || wfHas(w); }).length,
      pravka: S.k.filter(function (w) { return !w.udalitW && (w.nazvanie != null || w.rasskaz != null || w.komnata || WF.some(function (f) { return w[f[0]] != null; })); }).length,
      skryt: S.k.filter(function (w) { return w.skryt && !w.udalitW; }).length, vernut: (S.vernut || []).length, znak: znakChanged(),
      komn: S.komn.novye.length + S.komn.udalit.length + S.komn.vernut.length + (poryCh() ? 1 : 0) + titulCh(), shrift: shriftCh() ? 1 : 0, kalk: kalkCh() ? 1 : 0,
      udalF: S.k.reduce(function (a, w) { return a + (w.udalitW ? 0 : (w.udalit || []).length); }, 0),
      tochki: S.novye.concat(S.k).filter(function (w) { return !w.udalitW && w.tochki && Object.keys(w.tochki).length; }).length,
      udalW: S.k.filter(function (w) { return w.udalitW; }).length,
      fon: fonCh() ? 1 : 0, fonV: fonCh() && S.fon.tip === "video" ? fonVids().length : 0, otz: otzCh(), rol: rolCh(), rolF: rolCh() ? rolFiles() : 0,
      otzF: S.otz ? S.otz.reduce(function (a, o) { return a + (o.media || []).filter(function (m) { return m.st === "ok" && isFile(m); }).reduce(function (b, m) { return b + (m.tip === "video" ? 2 : 1); }, 0); }, 0) : 0 };
  }
  // знак изменён, если мастер его трогал и он отличается от опубликованного (или опубликованного ещё нет)
  function znakChanged() {
    if (!S.znakEd) return false;
    var P = (window.KR_SLOJ && window.KR_SLOJ.znak) || ZN0;
    return Object.keys(ZN0).some(function (k) { return String(S.znak[k]) !== String(P[k] == null ? ZN0[k] : P[k]); });
  }
  function changeLines(c) {
    var L = [];
    if (c.m) L.push("Данные мастера: " + c.m + " " + plural(c.m, ["поле", "поля", "полей"]));
    if (c.k) L.push("Контакты: " + c.k + " " + plural(c.k, ["поле", "поля", "полей"]));
    if (c.logo) L.push("Новый знак");
    if (c.znak) L.push("Настройки водяного знака");
    if (c.raboty) L.push("Новые работы: " + c.raboty);
    if (c.pravka) L.push("Правка готовых работ: " + c.pravka);
    if (c.foto) L.push("Фото со знаком: " + c.foto);
    if (c.video) L.push("Видео со знаком: " + c.video);
    if (c.ssylki) L.push("Видео ссылкой: " + c.ssylki);
    if (c.udalV) L.push("Убрать видео: " + c.udalV);
    if (c.skryt) L.push("Скрыть с витрины: " + c.skryt);
    if (c.udalW) L.push("Удалить работы: " + c.udalW);
    if (c.udalF) L.push("Удалить фото: " + c.udalF);
    if (c.tochki) L.push("Точки на фото: " + c.tochki + " " + plural(c.tochki, ["работа", "работы", "работ"]));
    if (S.komn.novye.length) L.push("Новые комнаты: " + S.komn.novye.map(function (k) { return k.nazvanie; }).join(", "));
    if (S.komn.udalit.length) L.push("Удалить комнаты: " + S.komn.udalit.map(function (d) { return d.nazvanie || "комната"; }).join(", "));
    if (S.komn.vernut.length) L.push("Вернуть комнаты: " + S.komn.vernut.length);
    if (poryCh()) L.push("Порядок комнат в доме");
    if (titulCh()) L.push("Титульные фото комнат: " + titulCh());
    if (c.otz) L.push("Отзывы: " + S.otz.length + " на сайте");
    if (c.rol) L.push("Лента: " + S.rol.length + " видео");
    if (c.shrift) L.push("Шрифты");
    if (c.kalk) L.push("Цены для расчёта");
    if (c.vernut) L.push("Вернуть на витрину: " + c.vernut);
    if (c.fon) L.push("Фон витрины: " + fonName(S.fon));
    return L;
  }
  var PUB = null, PUBT = 0; // PUB - последняя публикация в этой вкладке: { sobrano, at, zerkalo }, PUBT - таймер проверки "уже на сайте"
  var PJ, PB = null; // PJ - настройка публикации с сайта (enc/p.json, зашифрована), PB - она же расшифрованная (код введён)
  function pubState(force) {
    if (PJ !== undefined && !force) return Promise.resolve();
    return KrPub.cfg().then(function (pj) { PJ = pj; return pj ? KrPub.saved(pj) : null; }).then(function (b) { PB = b; });
  }
  function vPaket() {
    // без промежуточного экрана "Проверяю": он и давал мигание. Состояние публикации грузится при старте.
    if (PJ !== undefined) return drawPaket();
    $("main").innerHTML = "";
    pubState().then(function () { drawPaket(); }, function () { drawPaket(); });
  }
  // настройку публикации видит только Александр: браузер с отметкой "свой" (заходил на главную сайта) или ссылка #nastrojka
  function owner() { try { if (localStorage.getItem("mebel-site-staff")) return true; } catch (e) {} return location.hash === "#nastrojka" || /[?&]vladelec\b/.test(location.search); }
  function drawPaket(done, still) {
    if (TAB !== "paket") return;
    var c = changes(), L = changeLines(c), any = L.length > 0, share = !!(navigator.canShare && navigator.share), on = !!(PJ && PB);
    var list = any ? '<div class="list">' + L.map(function (t) { return '<div class="row"><span class="sp">' + esc(t) + "</span></div>"; }).join("") + "</div>" :
      '<p style="margin:0;color:var(--muted)">Пока нечего публиковать: вы ничего не меняли.</p>';
    var wait = KrPub.zhdat(PB);
    var h = '<section role="tabpanel"' + (still ? ' class="still"' : "") + "><h1>Опубликовать</h1>";
    if (done) h += '<div class="card pub-ok" id="pOk"><h2>Опубликовано</h2><p id="pOkT">Правки ушли на сайт. Проверяю, когда их увидят клиенты. Обычно это ' + esc(wait) + '. Страницу можно не держать открытой.</p>' +
      '<p class="save" id="pOkS" role="status" aria-live="polite"><span class="pdot"></span><span>Ждём, пока сайт обновится…</span></p><p class="note" id="pRaz" hidden></p><div class="btns"><a class="btn" href="../klient/">Открыть витрину</a></div></div>';
    if (on) {
      h += '<p class="lead">Всё, что вы поменяли в Мастерской, уходит на витрину одной кнопкой.</p><div class="card"><div class="eyebrow" style="margin-top:0">Что изменится</div>' + list +
        '<div class="btns"><button type="button" class="btn" id="pGo"' + (any ? "" : " disabled") + ">Опубликовать на сайт</button></div></div>";
    } else if (PJ) {
      h += '<p class="lead">Один раз на этом телефоне введите код мастера - 12 цифр, его дал Александр. Потом публикация - одной кнопкой.</p>' +
        '<div class="card"><div class="f"><label for="pCode">Код мастера</label><input id="pCode" inputmode="numeric" enterkeyhint="go" autocomplete="off" placeholder="0000-0000-0000" maxlength="20"></div>' +
        '<label class="chk"><input type="checkbox" id="pRem" checked> Запомнить на этом устройстве (на чужом телефоне снимите галочку)</label>' +
        '<div class="btns"><button type="button" class="btn" id="pUn">Включить публикацию</button></div><p class="save" id="pMsg" role="status"></p></div>' +
        '<div class="card"><div class="eyebrow" style="margin-top:0">Что изменится</div>' + list + "</div>";
    } else {
      h += '<p class="lead">Публикация прямо на сайт пока не включена - её включает Александр. А пока правки можно отправить ему файлом: «Дополнительно» внизу.</p><div class="card"><div class="eyebrow" style="margin-top:0">Что изменится</div>' + list + "</div>";
    }
    h += '<div class="eyebrow">Как это работает</div><ol class="how">' +
      (PJ && !PB ? "<li>Введите код мастера выше. Это нужно один раз на этом телефоне.</li>" : "") +
      "<li>Поменяйте, что нужно, во вкладках «О мастере», «Работы» и «Знак». Всё сохраняется само, даже если закрыть страницу.</li>" +
      "<li>Вернитесь сюда и нажмите «Опубликовать на сайт». Дождитесь надписи «Опубликовано».</li>" +
      "<li>Через " + esc(wait) + " откройте витрину и проверьте. Не видно правок - обновите страницу.</li></ol>";
    h += '<details class="more"' + (!PJ ? " open" : "") + "><summary>Дополнительно</summary>" +
      '<div class="mi"><b>Отправить правки файлом</b><p>Если публикация не работает: файл с правками, фото и видео уже со знаком. Отправьте его Александру в WhatsApp или Telegram.</p>' +
      '<div class="btns"><button type="button" class="btn l sm" id="pDl"' + (any ? "" : " disabled") + ">Скачать файл</button>" + (share ? '<button type="button" class="btn l sm" id="pSh"' + (any ? "" : " disabled") + ">Отправить файлом</button>" : "") + "</div></div>" +
      '<div class="mi"><b>Очистить черновик</b><p>Стереть всё, что вы поменяли, но ещё не опубликовали. Опубликованное на сайте останется.</p><div class="btns"><button type="button" class="btn l sm" id="pClr">Очистить черновик</button></div></div>' +
      (PB ? '<div class="mi"><b>Чужой телефон?</b><p>Забыть код мастера на этом устройстве.</p><div class="btns"><button type="button" class="btn l sm" id="pOff">Отключить публикацию здесь</button></div></div>' : "") +
      (owner() ? '<div class="mi"><b>Для Александра</b><p>Ключ GitHub, репозиторий и код мастера.</p><div class="btns"><button type="button" class="btn l sm" id="pSet">Настройка публикации</button>' + (PJ ? '<button type="button" class="btn l sm" id="pZer">Сразу на новый адрес</button>' : "") + "</div></div>" : "") +
      "</details></section>";
    $("main").innerHTML = h;
    if ($("pGo")) $("pGo").onclick = function () { publish().then(function () { drawPaket(true, true); scrollTo(0, 0); }, err); };
    if (done) { watchPub(); razmerSajta(); }
    if ($("pUn")) {
      var inp = $("pCode");
      inp.oninput = function () { var d = KrPub.digits(inp.value).slice(0, 12); var f = KrPub.fmtCode(d); if (f !== inp.value) inp.value = f; };
      $("pUn").onclick = function () {
        var code = KrPub.digits(inp.value);
        if (code.length !== 12) { $("pMsg").textContent = "В коде 12 цифр"; return; }
        $("pUn").disabled = true; $("pMsg").textContent = "Проверяю код…";
        KrPub.unlock(code, PJ, $("pRem").checked).then(function (b) { PB = b; toast("Публикация включена"); drawPaket(false, true); },
          function (e) { $("pUn").disabled = false; $("pMsg").textContent = e.message || String(e); });
      };
      inp.onkeydown = function (e) { if (e.key === "Enter") $("pUn").click(); };
    }
    $("pDl").onclick = function () { pack().then(function (r) { var a = document.createElement("a"); a.href = URL.createObjectURL(r.blob); a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); toast("Файл скачан: " + r.name); }).catch(err); };
    if ($("pSh")) $("pSh").onclick = function () {
      pack().then(function (r) {
        var f = new File([r.blob], r.name, { type: "application/zip" });
        if (!navigator.canShare({ files: [f] })) { toast("Этот телефон не умеет отправлять файл - нажмите «Скачать файл»"); return; }
        return navigator.share({ files: [f], title: "Правки витрины", text: "Правки витрины из Мастерской" }).catch(function (e) { if (e && e.name !== "AbortError") throw e; });
      }).catch(err);
    };
    $("pClr").onclick = function () {
      if (!confirm("Стереть все неопубликованные правки и файлы из этого браузера?")) return;
      clearDraft(); toast("Черновик очищен"); go("paket");
    };
    if ($("pOff")) $("pOff").onclick = function () { KrPub.forget().then(function () { PB = null; toast("На этом устройстве публикация отключена"); drawPaket(false, true); }); };
    if ($("pSet")) $("pSet").onclick = vSetup;
    if ($("pZer")) $("pZer").onclick = vZerkalo;
  }
  // после публикации раз в 15 с смотрим, видят ли правки клиенты (тот же адрес, что у Мастерской), до 40 минут
  function watchPub() {
    clearTimeout(PUBT);
    if (!PUB || !PB) return;
    var t0 = PUB.at;
    (function check() {
      if (!$("pOkS") || !PUB || PUB.at !== t0) return;
      KrPub.naSajte(PUB.sobrano, PB.pin).then(function (ok) {
        var st = $("pOkS"); if (!st || !PUB || PUB.at !== t0) return;
        var min = Math.floor((Date.now() - t0) / 60000);
        if (ok) {
          st.innerHTML = "<span><b>Уже на сайте.</b> Клиенты видят правки. Если витрина у вас уже открыта - обновите страницу.</span>";
          st.classList.add("ok"); $("pOkT").textContent = "Правки ушли на сайт.";
          if (window.KR_SLOJ) window.KR_SLOJ.sobrano = PUB.sobrano; banner();
          return;
        }
        if (Date.now() - t0 > 40 * 60000) { st.textContent = "Сайт обновляется дольше обычного. Правки сохранены и появятся сами - проверьте витрину позже."; return; }
        st.innerHTML = '<span class="pdot"></span><span>Ждём, пока сайт обновится…' + (min ? " прошло " + min + " мин." : "") + (PUB.zerkalo && PUB.zerkalo !== "ok" ? " Сразу на новый адрес отправить не вышло, поэтому чуть дольше." : "") + "</span>";
        PUBT = setTimeout(check, 15000);
      });
    })();
  }
  // место на GitHub: показываем после публикации, с 700 МБ - предупреждение (видео лучше давать ссылками на ВК/YouTube/Rutube)
  function razmerSajta() {
    if (!PB) return;
    KrPub.razmer(PB).then(function (mb) {
      var e = $("pRaz"); if (!e || mb == null) return;
      e.hidden = false;
      e.innerHTML = mb >= 700 ? "<b>Сайт занимает " + mb + " МБ из рекомендованных 1000.</b> Места остаётся мало: новые длинные видео лучше выкладывать в ВК, YouTube или Rutube и давать ссылку. Напишите Александру." :
        "Сайт занимает " + mb + " МБ из рекомендованных 1000.";
    });
  }
  function clearDraft() {
    S.novye.concat(S.k).forEach(function (w) { (w.media || []).forEach(function (m) { del("m:" + m.id); del("o:" + m.id); del("k:" + m.id); }); });
    if (S.logo) del("logo");
    fonVids(true).forEach(function (m) { del("m:" + m.id); del("k:" + m.id); });
    (S.otz || []).forEach(function (o) { (o.media || []).forEach(function (m) { del("m:" + m.id); del("o:" + m.id); del("k:" + m.id); }); });
    (S.rol || []).forEach(function (v) { del("m:" + v.id); del("k:" + v.id); del("c:" + v.id); });
    RCOV = null;
    S = { master: {}, kontakty: {}, znak: S.znak, znakEd: false, novye: [], k: [], logoV: S.logoV || 0, komn: { novye: [], udalit: [], vernut: [] } };
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    LOGO_RASTER = null; counts();
  }
  function err(e) { $("busy").hidden = true; $("busyX").hidden = false; toast("Не получилось: " + (e && e.message || e), 6000); }
  function busy(t, sub, p) { $("busy").hidden = false; $("busyX").hidden = true; $("busyT").textContent = t; $("busyS").textContent = sub || ""; $("busyP").style.width = ((p || 0) * 100).toFixed(1) + "%"; }
  function wTitle(id) { var w = workById(id); return w ? w.nazvanie : ""; }

  // Публикация: свежие правки с GitHub + черновик -> новые зашифрованные файлы и m.bin одним коммитом.
  function publish() {
    var B = PB, key, L, files = [], c = changes(), nF = c.foto + c.video * 2 + (c.logo ? 1 : 0) + c.fonV * 2 + c.otzF + c.rolF, iF = 0;
    var MAX = VID_MAX * 1048576; // одно видео-файл - не больше VID_MAX МБ: длинные ролики - ссылкой на ВК, YouTube, Rutube
    busy("Публикую", "Проверяю доступ", .02);
    function enc(id) {
      return get(id).then(function (b) {
        if (!b) throw new Error("Файл пропал из черновика - добавьте его заново");
        if (!b.size) return "";
        if (b.size > MAX) throw new Error("Видео " + Math.round(b.size / 1048576) + " МБ - слишком большое для сайта (файлом до " + VID_MAX + " МБ, это ролик до 30 секунд). Уберите его, выложите в ВК, YouTube или Rutube и добавьте кнопкой «Ссылка на видео»");
        iF++; busy("Публикую", "Шифрую файлы: " + iF + " из " + nF, .05 + .25 * iF / Math.max(1, nF));
        return b.arrayBuffer();
      }).then(function (ab) {
        if (!ab) return "";
        return KrPub.seal(key, ab).then(function (u) { var n = KrPub.rnd(12); files.push({ name: n + ".bin", data: u }); return "@" + n; });
      });
    }
    function media(list) {
      var out = { foto: [], video: [], map: {} }; // map: id фото черновика -> "@id" на сайте (для точек)
      return list.filter(function (m) { return m.st === "ok"; }).reduce(function (p, m) {
        return p.then(function () {
          if (m.tip === "ssylka") { out.video.push({ ssylka: m.ssylka }); return; }
          if (m.tip === "video") return enc("m:" + m.id).then(function (f) { return enc("k:" + m.id).then(function (k) { out.video.push({ fajl: f, oblozhka: k, w: m.w, h: m.h, sek: m.dur }); }); });
          return enc("m:" + m.id).then(function (f) { out.foto.push({ src: f, znak: true }); out.map[m.id] = f; });
        });
      }, Promise.resolve()).then(function () { return out; });
    }
    return KrPub.siteKey(B.pin).then(function (k) {
      key = k; busy("Публикую", "Беру с сайта то, что уже опубликовано", .04);
      return KrPub.readSloj(B, k);
    }).then(function (cur) {
      L = cur || {};
      L.v = 1; L.master = L.master || {}; L.kontakty = L.kontakty || {}; L.novye_raboty = L.novye_raboty || []; L.k_rabotam = L.k_rabotam || []; L.skryt = L.skryt || []; L.imena = L.imena || {};
      // запись работы в правках: своя опубликованная - в novye_raboty, исходная - в k_rabotam (создаём по нужде)
      function findT(id) { return L.novye_raboty.filter(function (x) { return x.id === id; })[0] || L.k_rabotam.filter(function (x) { return x.rabota === id; })[0] || null; }
      function target(id) { var t = findT(id); if (!t) { t = { rabota: id, foto: [], video: [] }; L.k_rabotam.push(t); } return t; }
      function hide(id, nm) { if (L.skryt.indexOf(id) < 0) { L.skryt.push(id); L.imena[id] = nm || wTitle(id) || "Работа"; } }
      function delFoto(id, ref) {
        var t = findT(id), hit = false;
        if (t && t.foto) { var n = t.foto.length; t.foto = t.foto.filter(function (f) { return f.src !== ref; }); hit = t.foto.length < n; } // своё фото - убрать из правок совсем
        if (!hit) { L.udalit_foto = L.udalit_foto || {}; var a = L.udalit_foto[id] = L.udalit_foto[id] || []; if (a.indexOf(ref) < 0) a.push(ref); }
        if (L.tochki && L.tochki[id]) delete L.tochki[id][ref];
      }
      // видео работы: своё (в правках) - убрать из записи, исходное - в udalit_video
      function delVideo(id, k) {
        var t = findT(id), hit = false;
        if (t && t.video) { var n = t.video.length; t.video = t.video.filter(function (v) { return (v.fajl || v.ssylka) !== k; }); hit = t.video.length < n; }
        if (!hit) { L.udalit_video = L.udalit_video || {}; var a = L.udalit_video[id] = L.udalit_video[id] || []; if (a.indexOf(k) < 0) a.push(k); }
      }
      function setTochki(id, ref, list) { if (!ref) return; L.tochki = L.tochki || {}; (L.tochki[id] = L.tochki[id] || {})[ref] = list; }
      function delWork(id) {
        var own = L.novye_raboty.some(function (x) { return x.id === id; });
        L.novye_raboty = L.novye_raboty.filter(function (x) { return x.id !== id; });
        L.k_rabotam = L.k_rabotam.filter(function (x) { return x.rabota !== id; });
        L.skryt = L.skryt.filter(function (x) { return x !== id; }); delete L.imena[id];
        if (L.udalit_foto) delete L.udalit_foto[id]; if (L.udalit_video) delete L.udalit_video[id]; if (L.tochki) delete L.tochki[id];
        if (L.fon && L.fon.tip === "foto" && L.fon.rabota === id) delete L.fon; // фон был фото этой работы - вернётся подборка
        if (!own) { L.udalit_raboty = L.udalit_raboty || []; if (L.udalit_raboty.indexOf(id) < 0) L.udalit_raboty.push(id); }
      }
      // комнаты
      var KD = S.komn, moves = {};
      if (KD.novye.length || KD.udalit.length || KD.vernut.length) {
        var LK = L.komnaty = L.komnaty || {}; LK.novye = LK.novye || []; LK.udalit = LK.udalit || []; LK.imena = LK.imena || {};
        KD.novye.forEach(function (k) { LK.novye.push({ id: k.id, nazvanie: k.nazvanie, hint: k.hint || "", posle: k.posle || "" }); });
        KD.udalit.forEach(function (d) {
          (D.raboty || []).forEach(function (w) { if (roomOf(w.id) === d.id) moves[w.id] = d.kuda || ""; }); // работы удаляемой комнаты
          var j = -1; LK.novye.forEach(function (k, i) { if (k.id === d.id) j = i; });
          if (j >= 0) LK.novye.splice(j, 1);
          else if (LK.udalit.indexOf(d.id) < 0) { LK.udalit.push(d.id); LK.imena[d.id] = d.nazvanie || ""; }
          LK.novye.forEach(function (k) { if (k.posle === d.id) k.posle = ""; });
        });
        KD.vernut.forEach(function (id) { LK.udalit = LK.udalit.filter(function (x) { return x !== id; }); });
      }
      Object.keys(S.master).forEach(function (k) { L.master[k] = String(S.master[k]).trim(); });
      Object.keys(S.kontakty).forEach(function (k) { L.kontakty[k] = String(S.kontakty[k]).trim(); });
      // знак с этого устройства - только если мастер его менял, иначе остаётся опубликованный (с другого устройства)
      if (S.znakEd || !L.znak) L.znak = S.znak; else S.znak = Object.assign({}, ZN0, L.znak);
      var chain = S.logo ? enc("logo").then(function (r) { if (r) L.logo = r; }) : Promise.resolve(), neu = [];
      S.novye.forEach(function (w) {
        chain = chain.then(function () { return media(w.media || []); }).then(function (md) {
          if (!md.foto.length && !md.video.length && !w.nazvanie && !w.rasskaz && !wfHas(w)) return;
          var nw = { id: w.id, nazvanie: w.nazvanie || "Новая работа", komnata: w.komnata, rasskaz: w.rasskaz || "", foto: md.foto, video: md.video };
          WF.forEach(function (f) { if (w[f[0]] && String(w[f[0]]).trim()) nw[f[0]] = String(w[f[0]]).trim(); });
          neu.push(nw);
          Object.keys(w.tochki || {}).forEach(function (key) { if (key.indexOf("m:") === 0) setTochki(w.id, md.map[key.slice(2)], w.tochki[key]); });
        });
      });
      chain = chain.then(function () { L.novye_raboty = neu.concat(L.novye_raboty); });
      S.k.forEach(function (w) {
        if (w.udalitW) { chain = chain.then(function () { delWork(w.rabota); delete moves[w.rabota]; }); return; }
        chain = chain.then(function () { return media(w.media || []); }).then(function (md) {
          var txt = (w.nazvanie != null && w.nazvanie.trim()) || (w.rasskaz != null && w.rasskaz.trim()) || WF.some(function (f) { return w[f[0]] != null; });
          if (txt || md.foto.length || md.video.length) {
            // своя опубликованная работа - правим её запись, чужая (из исходных данных) - запись в k_rabotam
            var t = L.novye_raboty.filter(function (x) { return x.id === w.rabota; })[0] || L.k_rabotam.filter(function (x) { return x.rabota === w.rabota; })[0];
            if (!t) { t = { rabota: w.rabota, foto: [], video: [] }; L.k_rabotam.push(t); }
            if (w.nazvanie != null && w.nazvanie.trim()) t.nazvanie = w.nazvanie.trim();
            if (w.rasskaz != null && w.rasskaz.trim()) t.rasskaz = w.rasskaz.trim();
            WF.forEach(function (f) { if (w[f[0]] != null) t[f[0]] = String(w[f[0]]).trim(); }); // пустое значение - стереть поле
            t.foto = (t.foto || []).concat(md.foto); t.video = (t.video || []).concat(md.video);
          }
          if (w.skryt) hide(w.rabota, w.nazvanie && w.nazvanie.trim());
          if (w.komnata && !(w.rabota in moves)) target(w.rabota).komnata = w.komnata;
          (w.udalit || []).forEach(function (ref) { delFoto(w.rabota, ref); });
          (w.udalitV || []).forEach(function (k) { delVideo(w.rabota, k); });
          Object.keys(w.tochki || {}).forEach(function (key) {
            var ref = key.indexOf("m:") === 0 ? md.map[key.slice(2)] : key;
            if (ref && (w.udalit || []).indexOf(ref) < 0) setTochki(w.rabota, ref, w.tochki[key]);
          });
        });
      });
      // работы из удалённых комнат: в выбранную комнату или скрыть
      chain = chain.then(function () { Object.keys(moves).forEach(function (id) { if (moves[id]) target(id).komnata = moves[id]; else hide(id); }); });
      if (shriftCh()) L.shrift = { titul: shrVal("titul"), kartochki: shrVal("kartochki") };
      if (kalkCh()) L.kalk = S.kalk;
      if (poryCh()) L.poryadok = S.poryadok.slice();
      // отзывы: весь список; фото, что уже на сайте, - их "@id", новые - шифруем (контакт не публикуем)
      if (otzCh()) {
        var oz = [];
        S.otz.forEach(function (o) {
          chain = chain.then(function () { return media(o.media || []); }).then(function (md) {
            oz.push({ id: o.id, imya: (o.imya || "").trim(), tekst: (o.tekst || "").trim(), data: o.data || "", otkuda: (o.otkuda || "").trim(), otvet: (o.otvet || "").trim(), rabota: o.rabota || "",
              foto: (o.foto || []).map(function (f) { return { src: refOf(f.src) }; }).concat(md.foto.map(function (f) { return { src: f.src }; })),
              video: (o.video || []).map(function (v) { return v.fajl ? { fajl: refOf(v.fajl), oblozhka: v.oblozhka ? refOf(v.oblozhka) : "" } : { ssylka: v.ssylka }; }).concat(md.video.map(function (v) { return v.ssylka ? { ssylka: v.ssylka } : { fajl: v.fajl, oblozhka: v.oblozhka }; })) });
          });
        });
        chain = chain.then(function () { L.otzyvy = oz.filter(function (o) { return o.tekst; }); });
      }
      // лента: весь список (порядок как у мастера)
      if (rolCh()) {
        var ln = [];
        S.rol.forEach(function (v) { chain = chain.then(function () { return rolOut(v, function (id) { return enc(id); }); }).then(function (o) { ln.push(o); }); });
        chain = chain.then(function () { L.lenta = ln; });
      }
      if (titulCh()) { L.titul = L.titul || {}; Object.keys(S.titul).forEach(function (id) { if (S.titul[id]) L.titul[id] = S.titul[id]; else delete L.titul[id]; }); }
      // фон: undefined - не трогаем, null - вернуть подборку, иначе новый фон
      chain = chain.then(function () { return fonOut(function (m) { return enc("m:" + m.id).then(function (f) { return enc("k:" + m.id).then(function (k) { return { f: f, k: k }; }); }); }); })
        .then(function (F) { if (F === null) delete L.fon; else if (F) L.fon = F; });
      return chain;
    }).then(function () {
      (S.vernut || []).forEach(function (id) { L.skryt = L.skryt.filter(function (x) { return x !== id; }); delete L.imena[id]; });
      L.sobrano = new Date().toISOString();
      return KrPub.seal(key, new TextEncoder().encode(JSON.stringify(L)));
    }).then(function (m) {
      files.push({ name: "m.bin", data: m });
      var msg = "Мастерская: " + changeLines(c).join(", ").toLowerCase();
      return KrPub.commitAll(B, files, msg, function (t, p) { busy("Публикую", t, .3 + .68 * p); });
    }).then(function (r) {
      PUB = { sobrano: L.sobrano, at: Date.now(), zerkalo: r && r.zerkalo };
      try { localStorage.setItem("kr-ms-pub", JSON.stringify({ at: Date.now(), sobrano: L.sobrano })); } catch (e) {}
      afterPublish(L);
      $("busy").hidden = true; $("busyX").hidden = false;
    });
  }
  // сайт обновится не сразу (1-2 или 10-20 минут, см. KrPub.zhdat), а Мастерская должна сразу показывать опубликованное как "было"
  function afterPublish(L) {
    Object.keys(S.master).forEach(function (k) { if (S.master[k].trim()) M0[k] = S.master[k].trim(); });
    Object.keys(S.kontakty).forEach(function (k) { if (S.kontakty[k].trim()) K0[k] = S.kontakty[k].trim(); });
    D.raboty = D.raboty || [];
    S.novye.forEach(function (w) { if (w.nazvanie || w.rasskaz || wfHas(w) || (w.media || []).length) { var x = { id: w.id, komnata: w.komnata, nazvanie: w.nazvanie || "Новая работа", rasskaz: w.rasskaz || "", foto: [] }; WF.forEach(function (f) { if (w[f[0]]) x[f[0]] = String(w[f[0]]).trim(); }); D.raboty.unshift(x); } });
    S.k.forEach(function (w) { var x = workById(w.rabota); if (!x) return; if (w.nazvanie && w.nazvanie.trim()) x.nazvanie = w.nazvanie.trim(); if (w.rasskaz && w.rasskaz.trim()) x.rasskaz = w.rasskaz.trim(); WF.forEach(function (f) { if (w[f[0]] != null) x[f[0]] = String(w[f[0]]).trim(); }); });
    // комната, удалённые фото, точки, удалённые работы - Мастерская сразу показывает их как опубликованные
    var mv = {}; S.komn.udalit.forEach(function (d) { (D.raboty || []).forEach(function (x) { if (roomOf(x.id) === d.id) mv[x.id] = d.kuda; }); });
    S.k.forEach(function (w) {
      var x = workById(w.rabota); if (!x) return;
      if (w.komnata) x.komnata = w.komnata;
      if (w.udalit && w.udalit.length) x.foto = (x.foto || []).filter(function (f) { return w.udalit.indexOf(refOf(f.src)) < 0; });
      if (w.tochki) (x.foto || []).forEach(function (f) { var r = refOf(f.src); if (w.tochki[r]) f.tochki = w.tochki[r]; });
    });
    Object.keys(mv).forEach(function (id) { var x = workById(id); if (x && mv[id]) x.komnata = mv[id]; });
    var gone = {}; S.k.forEach(function (w) { if (w.udalitW) gone[w.rabota] = 1; });
    D.raboty = D.raboty.filter(function (x) { return !gone[x.id] && L.skryt.indexOf(x.id) < 0; });
    var kd = {}; S.komn.udalit.forEach(function (d) { kd[d.id] = 1; });
    D.komnaty = (D.komnaty || []).filter(function (k) { return !kd[k.id]; });
    if (kalkCh()) D.kalk = S.kalk;
    // лента сразу как опубликованная; новые файлы по адресу f/<id>.jpg (служебный работник отдаст их, когда они дойдут до сайта)
    if (Array.isArray(L.lenta)) D.lenta = L.lenta.map(function (v) {
      var o = {}; Object.keys(v).forEach(function (k) { var x = v[k]; o[k] = typeof x === "string" && /^@[0-9a-f]{8,}$/.test(x) ? new URL("../f/" + x.slice(1) + ".jpg", location.href).href : x; }); return o;
    });
    window.KR_SLOJ = L;
    clearDraft(); banner();
  }
  function banner() {
    var b = $("banner"), P = null;
    try { P = JSON.parse(localStorage.getItem("kr-ms-pub") || "null"); } catch (e) {}
    var SL = window.KR_SLOJ || {};
    var wait = P && Date.now() - P.at < 40 * 60000 && String(SL.sobrano || "") < String(P.sobrano || "");
    b.hidden = !wait;
    if (wait) b.textContent = "Последняя публикация ещё появляется на витрине - обычно это " + KrPub.zhdat(PB) + ". Если здесь не видно новых правок, обновите страницу чуть позже.";
  }

  // ---------- Настройка публикации (Александр) ----------
  function vSetup() {
    TAB = "setup";
    [].forEach.call(document.querySelectorAll(".tabs button"), function (b) { b.setAttribute("aria-selected", "false"); });
    var g = KrPub.guess();
    $("main").innerHTML = '<section role="tabpanel"><h1>Настройка публикации</h1><p class="lead">Один раз, делает Александр. После неё мастер публикует правки сам: вводит код мастера и нажимает «Опубликовать».</p>' +
      (PJ ? '<p class="note"><b>Публикация уже настроена.</b> Новая настройка выдаст новый код мастера - старый перестанет работать.</p>' : "") +
      '<div class="card"><p style="margin-bottom:8px"><b style="font-weight:500">1. Токен GitHub.</b> Откройте <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com → Fine-grained token</a>:</p>' +
      '<ul style="margin:0 0 6px 20px;color:var(--muted);font-size:14.5px"><li>Token name - «Мастерская», Expiration - на год;</li><li>Repository access - <b>Only select repositories</b>, выбрать только репозиторий сайта;</li><li>Permissions → Repository → <b>Contents: Read and write</b> (остальное не трогать);</li><li>Generate token, скопировать и вставить ниже.</li></ul></div>' +
      '<div class="card g2"><div class="f w"><label for="sTok">Токен GitHub</label><input id="sTok" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…"></div>' +
      '<div class="f"><label for="sRepo">Репозиторий сайта</label><input id="sRepo" spellcheck="false" value="' + esc(g.repo) + '" placeholder="владелец/название"></div>' +
      '<div class="f"><label for="sBr">Ветка</label><input id="sBr" spellcheck="false" value="' + esc(g.branch) + '"></div>' +
      '<div class="f w"><label for="sPath">Папки для файлов</label><textarea id="sPath" rows="2" spellcheck="false">' + esc(g.paths) + "</textarea><small>Первая - та, что видит сайт; вторая - копия в исходниках, чтобы наша следующая сборка не потеряла правки. Менять только при переезде сайта.</small></div>" +
      '<div class="f"><label for="sPin">Пин-код витрины</label><input id="sPin" type="password" inputmode="numeric" autocomplete="off"><small>Тот же, что на входе. Нужен, чтобы новые фото шифровались так же.</small></div>' +
      '<div class="f"><label>&nbsp;</label><label class="chk" style="margin-top:0"><input type="checkbox" id="sRem"> Сразу включить публикацию на этом устройстве</label></div></div>' +
      '<div class="btns"><button type="button" class="btn" id="sGo">Проверить и включить</button><button type="button" class="btn l" id="sBack">Назад</button></div><p class="save" id="sMsg" role="status" style="margin-top:10px"></p><div id="sOut"></div></section>';
    $("sBack").onclick = function () { go("paket"); };
    $("sGo").onclick = function () {
      $("sGo").disabled = true;
      KrPub.setup({ token: $("sTok").value, repo: $("sRepo").value, branch: $("sBr").value, paths: $("sPath").value, pin: $("sPin").value, remember: $("sRem").checked },
        function (t) { $("sMsg").textContent = t + "…"; }).then(function (r) {
        $("sTok").value = ""; $("sPin").value = ""; $("sMsg").textContent = "";
        PJ = r.pj; PB = $("sRem").checked ? r.B : null;
        $("sOut").innerHTML = '<div class="card pub-ok"><h2>Готово</h2><p>Код мастера:</p><div class="code" id="sCode">' + esc(r.code) + "</div>" +
          '<div class="btns"><button type="button" class="btn l sm" id="sCopy">Скопировать код</button></div>' +
          '<p class="note">Передайте код мастеру лично или в личном сообщении. Он вводит его в Мастерской во вкладке «Опубликовать» один раз на своём телефоне. Код больше нигде не показывается - сохраните его. Потеряли - пройдите настройку заново. Сайт подхватит настройку через ' + esc(KrPub.zhdat(r.B)) + '.</p></div>';
        $("sCopy").onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(r.code) : Promise.reject()).then(function () { toast("Код скопирован"); }, function () { toast("Выделите код и скопируйте вручную"); }); };
        $("sGo").disabled = false;
      }, function (e) { $("sGo").disabled = false; $("sMsg").textContent = e.message || String(e); });
    };
    scrollTo(0, 0);
  }

  // ---------- Сразу на новый адрес (Александр, 2026-11-29) ----------
  // Второй ключ GitHub - только на репозиторий нового адреса. Код мастера не меняется: настройка перешифровывается им же.
  function vZerkalo() {
    TAB = "setup";
    [].forEach.call(document.querySelectorAll(".tabs button"), function (b) { b.setAttribute("aria-selected", "false"); });
    var z = PB && PB.zerkalo, NEW = "vitrina-mastera/vitrina-mastera.github.io";
    $("main").innerHTML = '<section role="tabpanel"><h1>Сразу на новый адрес</h1><p class="lead">Новый адрес витрины сам подтягивает правки мастера, но GitHub делает это с опозданием - бывает, час и больше. С этим ключом каждая публикация сразу уходит и туда, и клиенты видят правки через 1-2 минуты.</p>' +
      (z ? '<p class="note"><b>Уже включено</b> для ' + esc(z.repo) + ". Можно заменить ключ (например, когда истечёт) или убрать.</p>" : "") +
      '<div class="card"><p style="margin-bottom:8px"><b style="font-weight:500">1. Ключ GitHub для нового адреса.</b> Откройте <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com → Fine-grained token</a>:</p>' +
      '<ul style="margin:0 0 6px 20px;color:var(--muted);font-size:14.5px"><li>Token name - «Мастерская, новый адрес», Expiration - на год;</li><li><b>Resource owner</b> - vitrina-mastera (организация нового адреса);</li><li>Repository access - <b>Only select repositories</b> → vitrina-mastera.github.io;</li><li>Permissions → Repository → <b>Contents: Read and write</b> (остальное не трогать);</li><li>Generate token, скопировать и вставить ниже.</li></ul></div>' +
      '<div class="card g2"><div class="f w"><label for="zTok">Ключ GitHub нового адреса</label><input id="zTok" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…"><small>Пустое поле - убрать: публикации снова пойдут только через основной адрес.</small></div>' +
      '<div class="f w"><label for="zCode">Код мастера</label><input id="zCode" inputmode="numeric" autocomplete="off" placeholder="0000-0000-0000" maxlength="20"><small>Тот же, что у мастера. Он не поменяется - мастеру ничего вводить заново не нужно.</small></div>' +
      '<details class="more" style="grid-column:1/-1"><summary>Репозиторий и папка</summary><div class="g2" style="margin-top:12px"><div class="f"><label for="zRepo">Репозиторий нового адреса</label><input id="zRepo" spellcheck="false" value="' + esc(z ? z.repo : NEW) + '"></div>' +
      '<div class="f"><label for="zBr">Ветка</label><input id="zBr" spellcheck="false" value="' + esc(z ? z.branch : "main") + '"></div>' +
      '<div class="f w"><label for="zPath">Папка для файлов</label><input id="zPath" spellcheck="false" value="' + esc(z ? z.paths.join(" ") : "krasnodar/enc/") + '"></div></div></details></div>' +
      '<div class="btns"><button type="button" class="btn" id="zGo">Проверить и сохранить</button><button type="button" class="btn l" id="zBack">Назад</button></div><p class="save" id="zMsg" role="status" style="margin-top:10px"></p></section>';
    var ci = $("zCode");
    ci.oninput = function () { var d = KrPub.digits(ci.value).slice(0, 12); var f = KrPub.fmtCode(d); if (f !== ci.value) ci.value = f; };
    $("zBack").onclick = function () { go("paket"); };
    $("zGo").onclick = function () {
      $("zGo").disabled = true;
      KrPub.zerkaloSetup({ code: ci.value, token: $("zTok").value, repo: $("zRepo").value, branch: $("zBr").value, paths: $("zPath").value }, PJ, function (t) { $("zMsg").textContent = t + "…"; }).then(function (r) {
        PJ = r.pj; if (PB) PB = r.B;
        $("zTok").value = ""; ci.value = "";
        $("zMsg").innerHTML = r.B.zerkalo ? "<b>Готово.</b> Следующая публикация мастера сразу уйдёт и на новый адрес." : "<b>Убрано.</b> Публикации идут только через основной адрес.";
        $("zGo").disabled = false;
      }, function (e) { $("zGo").disabled = false; $("zMsg").textContent = e.message || String(e); });
    };
    scrollTo(0, 0);
  }

  function pack() {
    $("busy").hidden = false; $("busyT").textContent = "Собираю файл"; $("busyX").hidden = true; $("busyS").textContent = ""; $("busyP").style.width = "10%";
    var files = [], P = { v: 1, sobrano: new Date().toISOString(), master: S.master, kontakty: S.kontakty, znak: S.znak, novye_raboty: [], k_rabotam: [], skryt: [] };
    function media(list) {
      var out = { foto: [], video: [] };
      list.forEach(function (m) {
        if (m.st !== "ok") return;
        if (m.tip === "video") { var n = "foto/ms-" + m.id + "." + m.ext, k = "foto/ms-" + m.id + "-kadr.jpg"; files.push([n, "m:" + m.id], [k, "k:" + m.id]); out.video.push({ fajl: n, oblozhka: k, w: m.w, h: m.h, sek: m.dur }); }
        else { var f = "foto/ms-" + m.id + ".jpg"; files.push([f, "m:" + m.id]); out.foto.push({ src: f, znak: true }); }
      });
      return out;
    }
    function tk(id, w) { // точки: "m:<id>" -> путь файла в пакете
      Object.keys(w.tochki || {}).forEach(function (key) {
        var ref = key.indexOf("m:") === 0 ? "foto/ms-" + key.slice(2) + ".jpg" : key;
        if ((w.udalit || []).indexOf(ref) >= 0) return;
        P.tochki = P.tochki || {}; (P.tochki[id] = P.tochki[id] || {})[ref] = w.tochki[key];
      });
    }
    if (S.komn.novye.length || S.komn.udalit.length) P.komnaty = { novye: S.komn.novye, udalit: S.komn.udalit.map(function (d) { return d.id; }) };
    var mv = {}; S.komn.udalit.forEach(function (d) { (D.raboty || []).forEach(function (w) { if (roomOf(w.id) === d.id) mv[w.id] = d.kuda || ""; }); });
    if (shriftCh()) P.shrift = { titul: shrVal("titul"), kartochki: shrVal("kartochki") };
    if (kalkCh()) P.kalk = S.kalk;
    if (poryCh()) P.poryadok = S.poryadok.slice();
    if (otzCh()) P.otzyvy = S.otz.map(function (o) { var md = media(o.media || []); return { id: o.id, imya: (o.imya || "").trim(), tekst: (o.tekst || "").trim(), data: o.data || "", otkuda: (o.otkuda || "").trim(), otvet: (o.otvet || "").trim(), rabota: o.rabota || "",
      foto: (o.foto || []).map(function (f) { return { src: refOf(f.src) }; }).concat(md.foto.map(function (f) { return { src: f.src }; })),
      video: (o.video || []).map(function (v) { return { fajl: refOf(v.fajl), oblozhka: v.oblozhka ? refOf(v.oblozhka) : "" }; }).concat(md.video.map(function (v) { return { fajl: v.fajl, oblozhka: v.oblozhka }; })) }; }).filter(function (o) { return o.tekst; });
    var rl = rolCh() ? Promise.all(S.rol.map(function (v) {
      return rolOut(v, function (id, x, kind) { var n = "foto/ms-" + x.id + (kind === "obl" ? "-obl.jpg" : kind === "kadr" ? "-kadr.jpg" : "." + (x.ext || "mp4")); files.push([n, id]); return Promise.resolve(n); });
    })).then(function (ln) { P.lenta = ln; }) : Promise.resolve();
    if (titulCh()) { P.titul = {}; Object.keys(S.titul).forEach(function (id) { P.titul[id] = S.titul[id] || ""; }); }
    S.novye.forEach(function (w) { var md = media(w.media || []); if (!md.foto.length && !md.video.length && !w.nazvanie && !w.rasskaz && !wfHas(w)) return; var nw = { id: w.id, nazvanie: w.nazvanie || "Новая работа", komnata: w.komnata, rasskaz: w.rasskaz || "", foto: md.foto, video: md.video }; WF.forEach(function (f) { if (w[f[0]] && String(w[f[0]]).trim()) nw[f[0]] = String(w[f[0]]).trim(); }); P.novye_raboty.push(nw); tk(w.id, w); });
    S.k.forEach(function (w) {
      if (w.udalitW) { (P.udalit_raboty = P.udalit_raboty || []).push(w.rabota); delete mv[w.rabota]; return; }
      var md = media(w.media || []), e = { rabota: w.rabota, foto: md.foto, video: md.video };
      if (w.komnata && !(w.rabota in mv)) e.komnata = w.komnata;
      if (w.udalit && w.udalit.length) { P.udalit_foto = P.udalit_foto || {}; P.udalit_foto[w.rabota] = w.udalit.slice(); }
      tk(w.rabota, w);
      if (w.nazvanie != null) e.nazvanie = w.nazvanie; if (w.rasskaz != null) e.rasskaz = w.rasskaz;
      var wf = false; WF.forEach(function (f) { if (w[f[0]] != null) { e[f[0]] = String(w[f[0]]).trim(); wf = true; } });
      if (md.foto.length || md.video.length || e.nazvanie != null || e.rasskaz != null || wf || e.komnata) P.k_rabotam.push(e);
      if (w.skryt) P.skryt.push(w.rabota);
    });
    Object.keys(mv).forEach(function (id) { if (mv[id]) P.k_rabotam.push({ rabota: id, komnata: mv[id], foto: [], video: [] }); else P.skryt.push(id); });
    var lg = S.logo ? get("logo").then(function (b) { if (b) { var n = "foto/logo-" + (S.logoV || 1) + (/svg/.test(S.logo.type) ? ".svg" : ".png"); P.logo = n; files.push([n, "logo"]); } }) : Promise.resolve();
    var fn = fonOut(function (m) { var n = "foto/ms-" + m.id + "." + m.ext, k = "foto/ms-" + m.id + "-kadr.jpg"; files.push([n, "m:" + m.id], [k, "k:" + m.id]); return Promise.resolve({ f: n, k: k }); })
      .then(function (F) { if (F === null) P.fon = { tip: "podborka" }; else if (F) P.fon = F; });
    return Promise.all([lg, fn, rl]).then(function () {
      return Promise.all(files.map(function (f) { return get(f[1]).then(function (b) { return b ? b.arrayBuffer() : new ArrayBuffer(0); }).then(function (ab) { return [f[0], new Uint8Array(ab)]; }); }));
    }).then(function (arr) {
      $("busyP").style.width = "70%";
      arr.unshift(["pravki.json", new TextEncoder().encode(JSON.stringify(P, null, 2))]);
      var d = new Date(), name = "pravki-" + d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2) + "-" + ("0" + d.getHours()).slice(-2) + ("0" + d.getMinutes()).slice(-2) + ".zip";
      var blob = zip(arr); $("busy").hidden = true; $("busyX").hidden = false;
      return { blob: blob, name: name };
    });
  }
  // ZIP без сжатия (фото и видео уже сжаты): локальные заголовки + центральный каталог
  var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = -1; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  function zip(files) {
    var parts = [], cd = [], off = 0, enc = new TextEncoder();
    function u16(v) { return [v & 255, (v >>> 8) & 255]; } function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var nm = enc.encode(f[0]), data = f[1], crc = crc32(data);
      var h = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0));
      parts.push(new Uint8Array(h), nm, data);
      cd.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += h.length + nm.length + data.length;
    });
    var cdl = cd.reduce(function (s, p) { return s + p.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdl), u32(off), u16(0)));
    return new Blob(parts.concat(cd, [end]), { type: "application/zip" });
  }

  // ---------- старт ----------
  // незаконченные записи (закрыли страницу посреди обработки) - помечаем ошибкой
  S.novye.concat(S.k, S.otz || []).forEach(function (w) { (w.media || []).forEach(function (m) { if (m.st === "work") { m.st = "err"; m.err = "Обработка прервалась - добавьте файл ещё раз"; } }); });
  if (S.fon) ["t", "w"].forEach(function (k) { var m = S.fon[k]; if (m && m.st === "work") { m.st = "err"; m.err = "Обработка прервалась - выберите видео ещё раз"; } });
  // Кнопка "Витрина" вверху ведёт на витрину для клиентов (klient/, дом на фото), а не на старую
  // страницу krasnodar/ (2026-12-04, мастер попадал на старый вариант). Раньше - только после входа
  // удержанием знака; теперь всегда: и по ссылке, и при открытии Мастерской закладкой или в новой вкладке.
  function kKlient(a) { if (a && a.pathname && /krasnodar\/?(index\.html)?$/.test(a.pathname)) a.href = "../klient/"; }
  function kNav() { [].forEach.call(document.querySelectorAll("nav.kn a"), kKlient); }
  setTimeout(kNav, 0); addEventListener("DOMContentLoaded", function () { setTimeout(kNav, 0); }); addEventListener("load", kNav);
  document.addEventListener("click", function (e) { var a = e.target && e.target.closest && e.target.closest("nav.kn a"); if (a) kKlient(a); }, true);
  function hh() { var t = document.querySelector(".top"); if (t) document.documentElement.style.setProperty("--hh", t.offsetHeight + "px"); }
  hh(); addEventListener("resize", hh);
  pubState().catch(function () {}); // заранее: вкладка "Опубликовать" откроется сразу, без мигания
  loadLogo().then(function () { counts(); banner(); go(/^#(opublikovat|paket)$/.test(location.hash) ? "paket" : /^#nastrojka$/.test(location.hash) ? "paket" : "master"); if (location.hash === "#nastrojka") pubState().then(vSetup, vSetup); });
  addEventListener("beforeunload", function (e) { if (REC) { e.preventDefault(); e.returnValue = ""; } });
})();
