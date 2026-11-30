// Запуск настоящего Electron-приложения (папка windows/) и проверка: главная, плашка пробного периода,
// окно ключа, активация, окончание пробного периода, нет ошибок на страницах, нет голоса.
// xvfb-run node test/electron_test.js [папка-скриншотов]
const { _electron: electron } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os");
const APP = path.resolve(__dirname, "..", "windows"), SHOTS = process.argv[2] || "";
const { execSync } = require("child_process");
let fail = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fail++; };
function key(name) { // ключ из закрытого ключа (только для проверки, если он есть на этой машине)
  const crypto = require("crypto"), pem = "/mnt/project-files/mebelshik-secret/pro-private.pem";
  if (!fs.existsSync(pem)) return null;
  const { ALPHA } = require(path.join(APP, "license.js"));
  const payload = Buffer.from("MEB1|9999|20261130|" + name), sig = crypto.sign(null, payload, crypto.createPrivateKey(fs.readFileSync(pem)));
  const all = Buffer.concat([Buffer.from([payload.length]), payload, sig]); let out = "", bits = 0, val = 0;
  for (const b of all) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += ALPHA[(val >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) out += ALPHA[(val << (5 - bits)) & 31];
  return "MEB1-" + out.match(/.{1,5}/g).join("-");
}
async function launch(ud) {
  const app = await electron.launch({ executablePath: require(path.join(APP, "node_modules", "electron")), args: [APP, "--user-data-dir=" + ud, "--no-sandbox"], env: { ...process.env, ELECTRON_DISABLE_SECURITY_WARNINGS: "1" } });
  const win = await app.firstWindow(); await win.waitForLoadState("load"); await win.waitForTimeout(1200); return { app, win };
}
(async () => {
  const ud = fs.mkdtempSync(path.join(os.tmpdir(), "mebelshik-"));
  let { app, win } = await launch(ud);
  const errs = []; win.on("pageerror", e => errs.push(e.message));
  ok(/konstruktor/.test(win.url()), "открылась главная: " + win.url());
  const badge = await win.textContent("#mbBadge").catch(() => "");
  ok(/Пробный период: 14 дней/.test(badge), "плашка: " + badge);
  ok(await win.evaluate(() => !window.webkitSpeechRecognition && !window.SpeechRecognition), "распознавания речи нет (в Windows ввод текстом)");
  if (SHOTS) await win.screenshot({ path: path.join(SHOTS, "win-home.png") });
  // все инструменты открываются без ошибок
  for (const p of ["kalkulyator/", "kp/", "raskroy/", "zakazy/", "konfigurator/", "bloknot/", "kalkulyator/?zamer=1"]) {
    await win.goto("app://mebelshik/" + p); await win.waitForLoadState("load"); await win.waitForTimeout(900);
    if (p === "kalkulyator/") { const t3 = await win.evaluate(async () => { try { return !!(await import("three")).Scene; } catch (e) { return e.message; } }); ok(t3 === true, "3D (three.js) в калькуляторе: " + t3); }
  }
  ok(!errs.length, "ошибок на страницах нет" + (errs.length ? ": " + errs.join(" | ") : ""));
  if (SHOTS) { await win.goto("app://mebelshik/kp/"); await win.waitForTimeout(1200); await win.screenshot({ path: path.join(SHOTS, "win-kp.png") }); }
  // окно ключа: неправильный ключ
  await win.goto("app://mebelshik/konstruktor/"); await win.waitForTimeout(1000);
  await win.click("#mbBadge"); await win.fill("#mbKeyIn", "MEB1-AAAAA-BBBBB"); await win.click("#mbKeyGo"); await win.waitForTimeout(300);
  ok(/не/.test(await win.textContent("#mbKeyErr")), "неверный ключ: " + await win.textContent("#mbKeyErr"));
  if (SHOTS) await win.screenshot({ path: path.join(SHOTS, "win-key.png") });
  await app.close();
  // пробный период закончился: сдвигаем дату первого запуска на 15 дней назад
  const f = path.join(ud, "licenziya.json"), st = JSON.parse(fs.readFileSync(f, "utf8"));
  st.first -= 15 * 86400000; fs.writeFileSync(f, JSON.stringify(st));
  ({ app, win } = await launch(ud));
  ok(/закончился/.test(await win.textContent("#mbBadge")), "после 14 дней: " + await win.textContent("#mbBadge"));
  // время работы за запуск вышло: подменяем ответ главного процесса (начало сеанса 21 минуту назад)
  await app.evaluate(({ ipcMain }) => { ipcMain.removeHandler("lic:get"); ipcMain.handle("lic:get", () => ({ state: "expired", daysLeft: 0, now: Date.now(), sessionStart: Date.now() - 21 * 60000 })); });
  await win.reload(); await win.waitForTimeout(1200);
  ok(await win.isVisible("#mbOver"), "через 20 минут без ключа - окно \"время закончилось\"");
  if (SHOTS) await win.screenshot({ path: path.join(SHOTS, "win-over.png") });
  await app.evaluate(({ ipcMain }) => ipcMain.removeHandler("lic:get"));
  await app.close(); ({ app, win } = await launch(ud));
  const k = key("Проверка Тест");
  if (k) {
    await win.goto("app://mebelshik/kalkulyator/"); await win.waitForTimeout(1500);
    const vb = await win.evaluate(() => [document.getElementById("edPill"), document.getElementById("zmOpenBtn")].map(e => e ? e.textContent.trim() : "-").join(" / "));
    ok(!/Голосом|голосом/.test(vb), "в калькуляторе подписи без голоса: " + vb);
    if (SHOTS) await win.screenshot({ path: path.join(SHOTS, "win-calc.png") });
    await win.goto("app://mebelshik/konstruktor/"); await win.waitForTimeout(1000);
    await win.click("#mbBadge"); await win.fill("#mbKeyIn", k); await win.click("#mbKeyGo"); await win.waitForTimeout(400);
    ok((await win.textContent("#mbBadge")) === "Pro", "после ввода ключа плашка: " + await win.textContent("#mbBadge"));
    await app.close(); ({ app, win } = await launch(ud));
    ok((await win.textContent("#mbBadge")) === "Pro", "Pro сохраняется после перезапуска");
  }
  await app.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
