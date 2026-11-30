// Проверка веб-части приложения без интернета: каждая страница открывается, нет ошибок и запросов наружу.
// node test/smoke.js www/windows [папка-скриншотов]
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || "www/windows"), SHOTS = process.argv[3] || "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png" };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
}).listen(0);
const PAGES = ["", "konstruktor/", "kalkulyator/", "kalkulyator/?zamer=1", "konfigurator/", "kp/", "raskroy/", "zakazy/", "bloknot/"];
(async () => {
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const b = await chromium.launch();
  let bad = 0;
  for (const vp of [{ name: "phone", width: 390, height: 844, isMobile: true, hasTouch: true }, { name: "pc", width: 1366, height: 800 }]) {
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
    for (const pg of PAGES) {
      const page = await ctx.newPage(), errs = [], ext = [];
      page.on("pageerror", e => errs.push("JS: " + e.message));
      page.on("console", m => { if (m.type() === "error") errs.push("console: " + m.text()); });
      await page.route("**/*", rt => { const u = rt.request().url(); if (u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:")) return rt.continue(); ext.push(u); return rt.abort(); });
      page.on("requestfailed", rq => { if (rq.url().startsWith(base)) errs.push("нет файла: " + rq.url()); });
      page.on("response", rs => { if (rs.status() >= 400) errs.push(rs.status() + " " + rs.url()); });
      await page.goto(base + pg, { waitUntil: "load" }); await page.waitForTimeout(1500);
      if (pg === "kalkulyator/") { // 3D: должен загрузиться three.js из vendor
        const ok = await page.evaluate(async () => { try { const T = await import("three"); return !!T.Scene; } catch (e) { return "ошибка: " + e.message; } });
        if (ok !== true) errs.push("three.js: " + ok);
      }
      const t = await page.title();
      const txt = await page.evaluate(() => document.body.innerText);
      for (const w of ["тестов", "отзыв", "Витрина мастера", "Краснодар"]) if (txt.includes(w)) errs.push("в тексте страницы осталось: " + w);
      if (SHOTS && (pg === "konstruktor/" || pg === "kalkulyator/" || pg === "bloknot/")) await page.screenshot({ path: path.join(SHOTS, vp.name + "-" + (pg.replace(/\W+/g, "") || "root") + ".png") });
      const line = `${vp.name} ${pg || "/"} - "${t}" ${errs.length ? "ОШИБКИ" : "ok"}${ext.length ? " / наружу: " + ext.length : ""}`;
      console.log(line); errs.forEach(e => console.log("   " + e)); ext.forEach(e => console.log("   -> " + e.slice(0, 120)));
      bad += errs.length + ext.length; await page.close();
    }
    await ctx.close();
  }
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
