// Проверка разбора ссылок на видео (razborSsylki): node site/tools/test-video-ssylki.js
// 1) текст функции одинаковый в витрине и в Мастерской; 2) реальные варианты ссылок ВК, YouTube, Rutube, ОК.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
function take(f) {
  const s = fs.readFileSync(path.join(root, f), "utf8"), a = s.indexOf("  // [razbor-ssylki]"), b = s.indexOf("\n    return null;\n  }\n", a);
  if (a < 0 || b < 0) throw new Error("нет razborSsylki в " + f);
  return s.slice(a, b + "\n    return null;\n  }\n".length);
}
const A = take("vitrina/puteshestvie/puteshestvie.js"), B = take("krasnodar/masterskaya/masterskaya.js");
if (A !== B) { console.error("razborSsylki отличается в витрине и Мастерской"); process.exit(1); }
const razbor = new Function(A + "; return razborSsylki;")();
const VK = "https://vk.com/video_ext.php?oid=-199415415&id=456239017&hd=2&autoplay=1";
const T = [
  ["https://vk.ru/video-199415415_456239017", { src: VK }],
  ["https://vk.com/video-199415415_456239017", { src: VK }],
  ["https://m.vk.com/video-199415415_456239017", { src: VK }],
  ["https://m.vk.ru/video-199415415_456239017?from=wall", { src: VK }],
  ["https://vkvideo.ru/video-199415415_456239017", { src: VK }],
  ["vkvideo.ru/video-199415415_456239017", { src: VK }],
  ["https://vk.ru/factura_and_forma?w=wall-199415415_7&z=video-199415415_456239017%2Fpl_post_-199415415_7", { src: VK }],
  ["https://vk.com/video?z=video-199415415_456239017%2Fpl_cat_trends", { src: VK }],
  ["https://vk.ru/video/@factura_and_forma?z=video-199415415_456239017", { src: VK }],
  ["https://vk.com/clip-199415415_456239017", { vert: true }],
  ["https://vk.ru/clips/factura_and_forma?z=clip-199415415_456239017", { vert: true }],
  ["https://vk.com/video-199415415_456239017?list=ln-AbC123xyz", { src: "https://vk.com/video_ext.php?oid=-199415415&id=456239017&list=ln-AbC123xyz&hd=2&autoplay=1" }],
  ["https://vk.com/video_ext.php?oid=-1&id=2&hash=abc", { src: "https://vk.com/video_ext.php?oid=-1&id=2&hash=abc" }],
  ["https://vk.ru/video12345_678", { src: "https://vk.com/video_ext.php?oid=12345&id=678&hd=2&autoplay=1" }],
  ["https://vk.ru/wall-199415415_7", { post: true, url: "https://vk.com/wall-199415415_7" }],
  ["https://m.vk.com/wall-199415415_7?from=group", { post: true }],
  ["https://vk.ru/factura_and_forma?w=wall-199415415_7", { post: true, url: "https://vk.com/wall-199415415_7" }],
  ["Посмотрите запись сообщества «Fактура и Fорма» https://vk.ru/wall-199415415_7 в ВКонтакте", { post: true }],
  ["Fактура и Fорма — Монтаж откосов\nhttps://vk.ru/video-199415415_456239017.", { src: VK }],
  ["https://youtu.be/dQw4w9WgXcQ?si=abcDEF123", { site: "YouTube", vert: false }],
  ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s", { site: "YouTube" }],
  ["https://m.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ", { site: "YouTube" }],
  ["https://youtube.com/shorts/dQw4w9WgXcQ?feature=share", { site: "YouTube", vert: true }],
  ["https://rutube.ru/video/0123456789abcdef0123456789abcdef/", { src: "https://rutube.ru/play/embed/0123456789abcdef0123456789abcdef?autoplay=1" }],
  ["https://rutube.ru/video/private/0123456789abcdef0123456789abcdef/?p=Key_-12", { src: "https://rutube.ru/play/embed/0123456789abcdef0123456789abcdef?autoplay=1&p=Key_-12" }],
  ["https://rutube.ru/shorts/0123456789abcdef0123456789abcdef/", { vert: true }],
  ["https://ok.ru/video/123456789", { site: "Одноклассники" }],
  ["https://vk.cc/abc123", null],
  ["https://vk.ru/factura_and_forma", null],
  ["https://vk.com/videos-199415415", null],
  ["https://example.com/video-1_2", null],
  ["просто текст", null],
  ["", null],
];
let bad = 0;
for (const [t, want] of T) {
  const r = razbor(t);
  const ok = want === null ? r === null : r && Object.keys(want).every((k) => (k === "vert" ? !!r[k] === want[k] : r[k] === want[k]));
  if (!ok) { bad++; console.error("ОШИБКА:", JSON.stringify(t), "->", JSON.stringify(r), "ждали", JSON.stringify(want)); }
}
console.log(bad ? bad + " из " + T.length + " не прошли" : "Все " + T.length + " ссылок разобраны верно");
process.exit(bad ? 1 : 0);
