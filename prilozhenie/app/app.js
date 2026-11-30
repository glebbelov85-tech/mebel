/* Мебельщик: мост между страницами инструментов и устройством.
   Подключается первым скриптом на каждой странице приложения (вставляет build_app.py).
   Android (Capacitor): сохранение файлов в Загрузки и "Поделиться", распознавание речи и голос телефона,
   внешние ссылки (WhatsApp, Telegram) - в своих приложениях.
   Windows (Electron): пробный период и ключ Pro, внешние ссылки - в браузере. */
(function () {
  "use strict";
  var PLATFORM = "__PLATFORM__", VERSION = "__VERSION__";
  window.MEBEL_APP = { platform: PLATFORM, version: VERSION, name: "Мебельщик" };
  document.documentElement.classList.add("mb-app", "mb-" + PLATFORM);

  function toast(text, btn) {
    var old = document.getElementById("mbToast"); if (old) old.remove();
    var el = document.createElement("div"); el.id = "mbToast"; el.setAttribute("role", "status");
    el.innerHTML = '<span></span>'; el.firstChild.textContent = text;
    if (btn) { var b = document.createElement("button"); b.type = "button"; b.textContent = btn.label; b.onclick = function () { el.remove(); btn.run(); }; el.appendChild(b); }
    var x = document.createElement("button"); x.type = "button"; x.className = "mb-x"; x.setAttribute("aria-label", "Закрыть"); x.textContent = "×"; x.onclick = function () { el.remove(); }; el.appendChild(x);
    (document.body || document.documentElement).appendChild(el);
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.remove(); }, btn ? 9000 : 5000);
  }
  window.MEBEL_APP.toast = toast;
  function ready(fn) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn); else fn(); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ======================= ANDROID =======================
  if (PLATFORM === "android") {
    var C = window.Capacitor;
    if (!C || !C.registerPlugin) { console.warn("Мебельщик: нет моста Capacitor - страница открыта не в приложении"); return; }
    var N = C.registerPlugin("Mebel"), FS = C.registerPlugin("Filesystem"), SH = C.registerPlugin("Share");

    // ---------- файлы: скачивание -> Загрузки + кнопка "Отправить" ----------
    function b64(blob) {
      return new Promise(function (ok, no) {
        var r = new FileReader(); r.onload = function () { ok(String(r.result).split(",")[1] || ""); }; r.onerror = function () { no(r.error); }; r.readAsDataURL(blob);
      });
    }
    var MIME = { pdf: "application/pdf", json: "application/json", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", csv: "text/csv", html: "text/html", txt: "text/plain", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" };
    function saveFile(href, name) {
      name = String(name || "fajl").replace(/[\\/:*?"<>|]+/g, "_");
      var ext = (name.split(".").pop() || "").toLowerCase();
      return fetch(href).then(function (r) { return r.blob(); }).then(function (blob) {
        var mime = blob.type || MIME[ext] || "application/octet-stream";
        return b64(blob).then(function (data) {
          return N.saveDownload({ name: name, data: data, mime: mime }).then(function (res) {
            toast('Файл "' + res.name + '" сохранён в папку "Загрузки"', { label: "Отправить", run: function () { share(name, data); } });
          }, function () { return share(name, data); });
        });
      }).catch(function (e) { toast("Не удалось сохранить файл: " + (e && e.message || e)); });
    }
    function share(name, data) {
      return FS.writeFile({ path: name, data: data, directory: "CACHE" }).then(function (w) {
        return SH.share({ title: name, files: [w.uri], dialogTitle: "Отправить или сохранить" });
      }).catch(function (e) { if (!/cancel/i.test(String(e && e.message))) toast("Не удалось отправить файл"); });
    }
    function isDl(a) { return a && a.tagName === "A" && a.hasAttribute("download") && /^(blob:|data:)/.test(a.href); }
    var aClick = HTMLAnchorElement.prototype.click, aDispatch = HTMLAnchorElement.prototype.dispatchEvent;
    HTMLAnchorElement.prototype.click = function () { if (isDl(this)) { saveFile(this.href, this.getAttribute("download")); return; } return aClick.call(this); };
    HTMLAnchorElement.prototype.dispatchEvent = function (ev) { if (ev && ev.type === "click" && isDl(this)) { saveFile(this.href, this.getAttribute("download")); return false; } return aDispatch.call(this, ev); };
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[download]") : null;
      if (isDl(a)) { e.preventDefault(); e.stopPropagation(); saveFile(a.href, a.getAttribute("download")); }
    }, true);

    // ---------- внешние ссылки: WhatsApp, Telegram, сайты - в своих приложениях ----------
    var winOpen = window.open;
    function external(u) {
      try { var url = new URL(u, location.href); return url.origin !== location.origin && /^(https?|mailto|tel|whatsapp|tg|sms|geo):$/.test(url.protocol) ? url.href : null; } catch (e) { return null; }
    }
    window.open = function (u) { var x = u && external(u); if (x) { N.openUrl({ url: x }); return null; } return winOpen.apply(window, arguments); };
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null; if (!a || a.hasAttribute("download")) return;
      var x = external(a.getAttribute("href")); if (x) { e.preventDefault(); N.openUrl({ url: x }); }
    });

    // ---------- печать: на телефоне через PDF ----------
    window.print = function () { toast('Печать с телефона: сохраните PDF или файл для печати и отправьте его кнопкой "Отправить". Удобнее печатать в версии для компьютера.'); };

    // ---------- распознавание речи: как в браузере, но через службу телефона ----------
    var seq = 0, live = {};
    N.addListener("golos", function (ev) {
      var r = live[ev.id]; if (!r) return;
      if (ev.type === "start") { r._fire("start", {}); r._fire("audiostart", {}); }
      else if (ev.type === "result") {
        if (!ev.final && !r.interimResults) return;
        var alt = { transcript: ev.text || "", confidence: ev.final ? 0.9 : 0 }, res = [alt];
        res.isFinal = !!ev.final; res.item = function (i) { return this[i]; };
        var list = [res]; list.item = function (i) { return this[i]; };
        r._fire("result", { resultIndex: 0, results: list });
      } else if (ev.type === "error") r._fire("error", { error: ev.error || "aborted", message: ev.message || "" });
      else if (ev.type === "end") { delete live[ev.id]; r._id = 0; r._fire("end", {}); }
    });
    function Rec() { this.lang = "ru-RU"; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1; this._id = 0; this._ls = {}; }
    Rec.prototype.addEventListener = function (t, f) { (this._ls[t] = this._ls[t] || []).push(f); };
    Rec.prototype.removeEventListener = function (t, f) { var a = this._ls[t] || []; var i = a.indexOf(f); if (i >= 0) a.splice(i, 1); };
    Rec.prototype._fire = function (t, ev) {
      ev.type = t; ev.target = this;
      try { if (typeof this["on" + t] === "function") this["on" + t](ev); } catch (e) { console.error(e); }
      (this._ls[t] || []).slice().forEach(function (f) { try { f(ev); } catch (e) { console.error(e); } });
    };
    Rec.prototype.start = function () {
      if (this._id) throw new DOMException("Распознавание уже идёт", "InvalidStateError");
      var me = this, id = ++seq; me._id = id; live[id] = me;
      N.listenStart({ id: id, lang: me.lang || "ru-RU", interim: !!me.interimResults }).catch(function (e) {
        if (!live[id]) return;
        me._fire("error", { error: /permission|разреш/i.test(String(e && e.message)) ? "not-allowed" : "service-not-allowed", message: String(e && e.message || "") });
        delete live[id]; me._id = 0; me._fire("end", {});
      });
    };
    Rec.prototype.stop = function () { if (this._id) N.listenStop({ id: this._id }); };
    Rec.prototype.abort = function () { if (this._id) N.listenAbort({ id: this._id }); };
    window.SpeechRecognition = window.webkitSpeechRecognition = Rec;

    // ---------- голос ответов: синтез речи телефона ----------
    var VOICE = { name: "Голос телефона", lang: "ru-RU", localService: true, default: true, voiceURI: "android-tts" };
    var tq = [], cur = null, tseq = 0;
    function Utt(text) { this.text = String(text || ""); this.lang = "ru-RU"; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null; this.onstart = this.onend = this.onerror = null; }
    Utt.prototype.addEventListener = function (t, f) { var o = this["on" + t]; this["on" + t] = function (e) { if (o) o(e); f(e); }; };
    function call(u, t) { try { if (u && typeof u["on" + t] === "function") u["on" + t]({ type: t, utterance: u }); } catch (e) { console.error(e); } }
    function pump() {
      if (cur || !tq.length) { synth.speaking = !!cur; return; }
      cur = tq.shift(); synth.speaking = true; cur._id = ++tseq;
      call(cur, "start");
      N.speak({ id: cur._id, text: cur.text, rate: cur.rate || 1, pitch: cur.pitch || 1 }).catch(function () { var u = cur; cur = null; call(u, "error"); pump(); });
    }
    N.addListener("tts", function (ev) {
      if (!cur || ev.id !== cur._id) return;
      var u = cur; cur = null; call(u, ev.type === "error" ? "error" : "end"); pump();
    });
    var synth = {
      speaking: false, pending: false, paused: false, onvoiceschanged: null,
      getVoices: function () { return [VOICE]; },
      speak: function (u) { tq.push(u); pump(); },
      cancel: function () { tq = []; var u = cur; cur = null; synth.speaking = false; N.speakStop(); if (u) call(u, "end"); },
      pause: function () {}, resume: function () {},
      addEventListener: function () {}, removeEventListener: function () {}
    };
    try { Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true }); } catch (e) { window.speechSynthesis = synth; }
    window.SpeechSynthesisUtterance = Utt;

    return;
  }

  // ======================= WINDOWS =======================
  if (PLATFORM === "windows") {
    // Распознавание речи в Electron не работает (нужны ключи Google) - прячем, страницы покажут ввод текстом.
    try { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; } catch (e) {}
    try { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; } catch (e) {}

    // голоса здесь нет: подписи про голос меняем на понятные для компьютера
    function words() {
      var q = document.querySelector('.quick a[href="kalkulyator/?zamer=1"]');
      if (q && !q.dataset.mb) { q.dataset.mb = 1; var bb = q.querySelector("b"), sp = q.querySelector(":scope > div > span"); if (bb) bb.textContent = "Замер по шагам"; if (sp) sp.textContent = "Кухня: отвечаете на вопросы - цена сразу"; }
      var m = document.querySelector(".quick a.main > div > span"); if (m && /голосом/.test(m.textContent)) m.textContent = "Шкаф-купе, кухня или любое изделие";
      var zc = document.querySelector(".zm-card b"); if (zc && /голосом/.test(zc.textContent)) zc.textContent = "Кухня по шагам";
      ["msvPill", "edPill", "voiceBtn", "zmOpenBtn", "zmOpenBtn2"].forEach(function (id) {
        var el = document.getElementById(id), t = el && el.lastChild;
        if (!t || t.nodeType !== 3) return;
        var v = t.textContent.replace("Замер голосом", "Замер по шагам").replace("Голосом", id === "msvPill" ? "Помощник" : "Словами");
        if (v !== t.textContent) t.textContent = v;
      });
    }
    new MutationObserver(words).observe(document.documentElement, { childList: true, subtree: true });

    var D = window.mebelDesk; if (!D) return;
    var BUY = "https://glebbelov85.gitverse.site/soft/mebelshik.html";
    var LIMIT_MIN = 20;

    function keyDialog(state) {
      var old = document.getElementById("mbKey"); if (old) old.remove();
      var w = document.createElement("div"); w.id = "mbKey";
      var expired = state && state.state === "expired";
      w.innerHTML = '<div class="mb-card" role="dialog" aria-modal="true" aria-labelledby="mbKeyH">' +
        '<div class="mb-head"><b id="mbKeyH">' + (state && state.state === "pro" ? "Мебельщик Pro" : "Ключ Pro") + '</b><button type="button" class="mb-x" data-close aria-label="Закрыть">×</button></div>' +
        (state && state.state === "pro"
          ? '<p>Программа активирована' + (state.name ? " на имя <b>" + esc(state.name) + "</b>" : "") + ". Спасибо за покупку!</p>"
          : '<p>' + (expired ? "Пробный период закончился. Программа работает " + LIMIT_MIN + " минут за один запуск, ваши данные сохраняются." : "Пробный период: осталось <b>" + state.daysLeft + " " + plural(state.daysLeft, ["день", "дня", "дней"]) + "</b>. Всё работает полностью.") + "</p>" +
            '<label class="mb-lab">Вставьте ключ из письма<textarea id="mbKeyIn" rows="4" spellcheck="false" placeholder="MEB1-..."></textarea></label>' +
            '<p class="mb-err" id="mbKeyErr" hidden></p>' +
            '<div class="mb-btns"><button type="button" class="mb-btn mb-p" id="mbKeyGo">Активировать</button><button type="button" class="mb-btn" id="mbBuy">Купить ключ</button></div>') +
        '<p class="mb-small">Мебельщик ' + esc(VERSION) + '. Поддержка: g_belov85@mail.ru</p></div>';
      w.addEventListener("click", function (e) { if (e.target === w || e.target.closest("[data-close]")) w.remove(); });
      document.body.appendChild(w);
      var go = document.getElementById("mbKeyGo");
      if (go) go.onclick = function () {
        var k = document.getElementById("mbKeyIn").value, err = document.getElementById("mbKeyErr");
        D.activate(k).then(function (r) {
          if (r && r.ok) { w.remove(); toast("Готово: Мебельщик Pro" + (r.name ? " на имя " + r.name : "") + ". Спасибо!"); lic(); var o = document.getElementById("mbOver"); if (o) o.remove(); }
          else { err.hidden = false; err.textContent = (r && r.error) || "Ключ не подошёл. Проверьте, что скопирован целиком."; }
        });
      };
      var buy = document.getElementById("mbBuy"); if (buy) buy.onclick = function () { D.openExternal(BUY); };
      var inp = document.getElementById("mbKeyIn"); if (inp) inp.focus();
    }
    window.MEBEL_APP.keyDialog = function () { D.license().then(keyDialog); };
    function plural(n, f) { n = Math.abs(n) % 100; var d = n % 10; return n > 10 && n < 20 ? f[2] : d === 1 ? f[0] : d >= 2 && d <= 4 ? f[1] : f[2]; }

    function badge(st) {
      if (window.MEBEL_TOOL !== "home") return;
      var host = document.querySelector(".hero .brand"); if (!host) return;
      var b = document.getElementById("mbBadge");
      if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "mbBadge"; host.appendChild(b); b.onclick = function () { D.license().then(keyDialog); }; }
      b.className = "mb-badge mb-" + st.state;
      b.textContent = st.state === "pro" ? "Pro" : st.state === "trial" ? "Пробный период: " + st.daysLeft + " " + plural(st.daysLeft, ["день", "дня", "дней"]) + " · ключ Pro" : "Пробный период закончился · ввести ключ";
    }
    function overlay() {
      if (document.getElementById("mbOver")) return;
      var w = document.createElement("div"); w.id = "mbOver";
      w.innerHTML = '<div class="mb-card"><b>Время работы без ключа на этот запуск закончилось</b><p>Все ваши расчёты и заказы сохранены. Перезапустите программу, чтобы поработать ещё ' + LIMIT_MIN + ' минут, или введите ключ Pro - тогда ограничений не будет.</p>' +
        '<div class="mb-btns"><button type="button" class="mb-btn mb-p" id="mbOvKey">Ввести ключ</button><button type="button" class="mb-btn" id="mbOvBuy">Купить ключ</button><button type="button" class="mb-btn" id="mbOvQuit">Закрыть программу</button></div></div>';
      document.body.appendChild(w);
      document.getElementById("mbOvKey").onclick = function () { D.license().then(keyDialog); };
      document.getElementById("mbOvBuy").onclick = function () { D.openExternal(BUY); };
      document.getElementById("mbOvQuit").onclick = function () { D.quit(); };
    }
    var warned = false;
    function watch(st) {
      if (st.state !== "expired") return;
      var left = st.sessionStart + LIMIT_MIN * 60000 - st.now;
      if (left <= 0) { overlay(); return; }
      if (!warned && left < 3 * 60000) { warned = true; toast("Без ключа осталось " + Math.ceil(left / 60000) + " мин работы на этот запуск. Данные сохраняются.", { label: "Ввести ключ", run: function () { D.license().then(keyDialog); } }); }
      setTimeout(lic, Math.min(left, 60000));
    }
    function lic() { D.license().then(function (st) { badge(st); watch(st); }); }
    D.onMenu(function (cmd) { if (cmd === "key") D.license().then(keyDialog); });
    ready(function () {
      lic();
      // первый запуск после установки: коротко сказать про пробный период
      D.license().then(function (st) { if (st.state === "trial" && st.firstLaunch && window.MEBEL_TOOL === "home") toast("Добро пожаловать! 14 дней Мебельщик работает полностью без ключа."); });
    });
  }
})();
