// Собирает build/icon.ico из PNG 16..256 (../ikonka/win/*.png): формат ICO с PNG внутри (Windows Vista+).
const fs = require("fs"), path = require("path");
const sizes = [16, 24, 32, 48, 64, 128, 256], imgs = sizes.map(s => fs.readFileSync(path.join(__dirname, "..", "..", "ikonka", "win", s + ".png")));
const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = 6 + 16 * sizes.length; const dir = [];
sizes.forEach((s, i) => { const e = Buffer.alloc(16); e[0] = s >= 256 ? 0 : s; e[1] = s >= 256 ? 0 : s; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(imgs[i].length, 8); e.writeUInt32LE(off, 12); off += imgs[i].length; dir.push(e); });
fs.writeFileSync(path.join(__dirname, "icon.ico"), Buffer.concat([head, ...dir, ...imgs]));
console.log("icon.ico готов");
