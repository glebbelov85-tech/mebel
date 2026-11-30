// Иконки из znak.svg: магазин 512, Android (обычная, круглая, адаптивная), Windows .ico, заставка.
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path");
const SVG = fs.readFileSync(path.join(__dirname, "znak.svg"), "utf8");
const RES = path.join(__dirname, "..", "android", "app", "src", "main", "res");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  async function shot(file, size, html) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await p.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }
  const full = s => SVG.replace("<svg ", `<svg width="${s}" height="${s}" `);
  const rounded = (s, r) => `<div style="width:${s}px;height:${s}px;border-radius:${r}px;overflow:hidden">${full(s)}</div>`;
  const round = s => `<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${SVG.replace("<svg ", `<svg width="${s}" height="${s}" `).replace('viewBox="0 0 512 512"', 'viewBox="-40 -40 592 592"').replace('<rect id="fon" width="512" height="512"', '<rect id="fon" x="-40" y="-40" width="592" height="592"')}</div>`;
  // адаптивная иконка: только знак, в безопасной зоне (центр 66%)
  const fg = s => SVG.replace("<svg ", `<svg width="${s}" height="${s}" `).replace('viewBox="0 0 512 512"', 'viewBox="-136 -136 784 784"').replace(/<rect id="fon"[^>]*\/>/, "");
  await shot(path.join(__dirname, "ikonka-512.png"), 512, full(512));               // RuStore: квадрат, углы скругляет магазин
  await shot(path.join(__dirname, "ikonka-256.png"), 256, rounded(256, 48));
  const D = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(D)) {
    await shot(path.join(RES, "mipmap-" + d, "ic_launcher.png"), 48 * k, rounded(48 * k, 9 * k));
    await shot(path.join(RES, "mipmap-" + d, "ic_launcher_round.png"), 48 * k, round(48 * k));
    await shot(path.join(RES, "mipmap-" + d, "ic_launcher_foreground.png"), 108 * k, fg(108 * k));
  }
  // знак для заставки (по центру экрана, без фона)
  await shot(path.join(RES, "drawable", "splash_znak.png"), 288, fg(288));
  // Windows: png 16..256 для .ico
  for (const s of [16, 24, 32, 48, 64, 128, 256]) await shot(path.join(__dirname, "win", s + ".png"), s, rounded(s, Math.round(s * 0.19)));
  await b.close();
})();
