// Проверка моста Android (app.js) в обычном Chromium с подменой Capacitor:
// распознавание речи, голос ответов, сохранение файлов, внешние ссылки, замер голосом в калькуляторе.
// node test/android_bridge.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..", "www", "android");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const MOCK = () => {
  const calls = window.__calls = [], ls = window.__ls = {};
  const plugin = name => new Proxy({}, { get: (t, m) => m === "addListener" ? (ev, f) => { (ls[name + ":" + ev] = ls[name + ":" + ev] || []).push(f); return Promise.resolve({ remove() {} }); }
    : (...a) => { calls.push([name, m, a[0]]); if (m === "saveDownload") return Promise.resolve({ name: a[0].name }); if (m === "writeFile") return Promise.resolve({ uri: "file:///x" }); return Promise.resolve({}); } });
  window.Capacitor = { registerPlugin: plugin };
  window.__emit = (name, ev, data) => (ls[name + ":" + ev] || []).forEach(f => f(data));
};
let fail = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fail++; };
(async () => {
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(MOCK);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(base + "konstruktor/"); await p.waitForTimeout(800);

  // 1. распознавание речи: последовательность событий как в браузере
  const seq = await p.evaluate(async () => {
    const out = [], r = new webkitSpeechRecognition(); r.lang = "ru-RU"; r.interimResults = true;
    r.onstart = () => out.push("start"); r.onend = () => out.push("end"); r.onerror = e => out.push("error:" + e.error);
    r.onresult = e => { const x = e.results[e.resultIndex]; out.push((x.isFinal ? "final:" : "live:") + x[0].transcript); };
    r.start(); await new Promise(s => setTimeout(s, 30));
    const id = __calls.filter(c => c[1] === "listenStart").pop()[2].id;
    __emit("Mebel", "golos", { id, type: "start" });
    __emit("Mebel", "golos", { id, type: "result", text: "шкаф купе", final: false });
    __emit("Mebel", "golos", { id, type: "result", text: "шкаф купе 2400", final: true });
    __emit("Mebel", "golos", { id, type: "end" });
    // второй раз - ошибка "не услышал"
    r.start(); await new Promise(s => setTimeout(s, 30));
    const id2 = __calls.filter(c => c[1] === "listenStart").pop()[2].id;
    __emit("Mebel", "golos", { id: id2, type: "error", error: "no-speech" }); __emit("Mebel", "golos", { id: id2, type: "end" });
    // чужой (старый) сеанс не должен попадать в новый
    __emit("Mebel", "golos", { id: id, type: "result", text: "старое", final: true });
    return out.join(" | ");
  });
  ok(seq === "start | live:шкаф купе | final:шкаф купе 2400 | end | error:no-speech | end", "распознавание: " + seq);

  // 2. голос ответов
  const tts = await p.evaluate(async () => {
    const out = []; const u = new SpeechSynthesisUtterance("Готово"); u.onend = () => out.push("end");
    speechSynthesis.speak(u); await new Promise(s => setTimeout(s, 20));
    const c = __calls.filter(c => c[1] === "speak").pop(); __emit("Mebel", "tts", { id: c[2].id, type: "end" });
    return out.join(",") + "|" + c[2].text + "|" + speechSynthesis.getVoices()[0].lang;
  });
  ok(tts === "end|Готово|ru-RU", "голос ответов: " + tts);

  // 3. файл заказа с главной -> Загрузки
  await p.evaluate(() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(['{"a":1}'], { type: "application/json" })); a.download = "zakaz.mebel.json"; a.click(); });
  await p.waitForTimeout(300);
  const sv = await p.evaluate(() => __calls.filter(c => c[1] === "saveDownload").map(c => c[2].name + ":" + atob(c[2].data)).join(","));
  ok(sv === 'zakaz.mebel.json:{"a":1}', "скачивание через a.click(): " + sv);
  // FileSaver (pdfmake) шлёт dispatchEvent на отдельную ссылку
  await p.evaluate(() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["%PDF"], { type: "application/pdf" })); a.download = "kp.pdf"; a.dispatchEvent(new MouseEvent("click")); });
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => __calls.some(c => c[1] === "saveDownload" && c[2].name === "kp.pdf" && c[2].mime === "application/pdf")), "скачивание через dispatchEvent (PDF)");
  ok(await p.evaluate(() => /Загрузки/.test((document.getElementById("mbToast") || {}).textContent || "")), "подсказка \"сохранён в Загрузки\" с кнопкой Отправить");

  // 4. внешние ссылки
  await p.evaluate(() => window.open("https://wa.me/79990000000?text=x", "_blank"));
  ok(await p.evaluate(() => __calls.some(c => c[1] === "openUrl" && /wa\.me/.test(c[2].url))), "WhatsApp через window.open -> приложение");

  // 5. замер голосом в калькуляторе включает микрофон телефона
  await p.goto(base + "kalkulyator/?zamer=1"); await p.waitForTimeout(1500);
  const mic = await p.$("#zmMic, .zm-mic, [id^=zmMic]");
  if (mic) { await mic.click(); await p.waitForTimeout(300); }
  ok(!!mic && await p.evaluate(() => __calls.some(c => c[1] === "listenStart")), "замер голосом: кнопка микрофона запускает распознавание телефона");
  ok(!errs.length, "ошибок JS нет" + (errs.length ? ": " + errs.join("; ") : ""));
  await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})();
