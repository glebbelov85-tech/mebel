// Скриншоты для RuStore и страницы товара: телефон 1080x1920 (и ПК 1600x1000) с примером заказа в рублях.
// node test/screenshots.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const PC = process.argv.includes("pc");
const ROOT = path.resolve(__dirname, "..", "www", PC ? "windows" : "android"), OUT = path.resolve(__dirname, "..", "magazin", PC ? "skrinshoty-pc" : "skrinshoty");
const EX = JSON.parse(fs.readFileSync(path.resolve(__dirname, "..", "..", "src", "order-format", "examples", "kuhnya.mebel.json"), "utf8"));
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const only = process.argv.filter(a => a !== "pc")[2] || "";
(async () => {
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const b = await chromium.launch();
  const ctx = await b.newContext(PC ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "ru-RU", timezoneId: "Asia/Omsk" } : { viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "ru-RU", timezoneId: "Asia/Omsk" });
  const p = await ctx.newPage(); p.on("pageerror", e => console.log("JS:", e.message));
  await p.goto(base + "konstruktor/");
  // пример заказа: кухня, в рублях, клиент из России
  const order = await p.evaluate(ex => {
    const MO = window.MebelOrder, o = JSON.parse(JSON.stringify(ex));
    o.currency = "RUB"; o.country = "RU";
    o.client = { name: "Сергей Иванов", phone: "+7 913 555-12-34", address: "Омск, ул. Ленина 10, кв. 25" };
    o.catalog = MO.defaultCatalog("RUB");
    const cv = v => Math.round(MO.convert(v, "KZT", "RUB") / 100) * 100;
    (o.extras || []).forEach(x => { if (x.price) x.price = cv(x.price); });
    (o.payments || []).forEach(x => { if (x.amount) x.amount = cv(x.amount); });
    (o.expenses || []).forEach(x => { if (x.amount) x.amount = cv(x.amount); });
    delete o.quote;
    localStorage.setItem("mebel-region", JSON.stringify({ country: "RU", currency: "RUB", set: true }));
    localStorage.setItem("mebel-site-order", JSON.stringify({ order: o, from: "kalkulyator", at: new Date().toISOString() }));
    return o;
  }, EX);
  async function shot(name, url, prep) {
    if (only && !name.includes(only)) return;
    await p.goto(base + url); await p.waitForTimeout(1800);
    if (prep) await prep(); await p.waitForTimeout(600);
    await p.evaluate(() => { const t = document.getElementById("mbToast") || document.querySelector(".toast,#toast"); if (t) t.remove(); document.querySelectorAll("#msToast,.ms-toast").forEach(e => e.remove()); });
    await p.screenshot({ path: path.join(OUT, name + ".png") }); console.log("снят", name);
  }
  // 1. калькулятор: открываем заказ
  await shot("2-kalkulyator", "kalkulyator/?from=home", async () => {
    await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /Посчитать/.test(x.textContent) && x.offsetParent); if (b) b.click(); });
    await p.waitForTimeout(800); await p.evaluate(() => window.scrollTo(0, 0));
  });
  await shot("1-glavnaya", "konstruktor/");
  await shot("3-zamer-golosom", "kalkulyator/?zamer=1");
  await shot("4-kp-dogovor", "kp/?from=kalkulyator");
  await shot("5-raskroy", "raskroy/?from=kalkulyator", async () => { await p.waitForTimeout(1500); });
  await shot("6-uchet-zakazov", "zakazy/?from=kalkulyator");
  await shot("7-bloknot", "bloknot/");
  await b.close(); srv.close();
})();
