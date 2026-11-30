// Пробный период и ключ Pro "Мебельщика".
// Ключ: MEB1-... = base32( длина | "MEB1|номер|ГГГГММДД|имя" | подпись Ed25519 ). Проверяется открытым ключом ниже,
// закрытый ключ есть только в генераторе ключей у владельца (в программе и в репозитории его нет).
"use strict";
const crypto = require("crypto"), fs = require("fs"), path = require("path");

const PUBLIC_KEY_B64 = "in4P13VLSOQ+wxiENevgYAZpQ4E0vm7DsWuAiFiYYew=";
const TRIAL_DAYS = 14, DAY = 86400000;
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // без 0/O и 1/I - их путают при переписывании

function b32decode(s) {
  const out = []; let bits = 0, val = 0;
  for (const ch of s) { const i = ALPHA.indexOf(ch); if (i < 0) throw new Error("bad char"); val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}
const PUB = crypto.createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(PUBLIC_KEY_B64, "base64")]), format: "der", type: "spki" });

/** Проверка ключа. Возвращает {ok, name, serial, date} или {ok:false, error}. */
function verify(text) {
  try {
    let s = String(text || "").toUpperCase().replace(/[\s\-_.]/g, "");
    if (!s.startsWith("MEB1")) return { ok: false, error: "Это не ключ Мебельщика: он должен начинаться с MEB1." };
    s = s.slice(4);
    const buf = b32decode(s), n = buf[0];
    if (!n || buf.length < 1 + n + 64) return { ok: false, error: "Ключ скопирован не целиком." };
    const payload = buf.subarray(1, 1 + n), sig = buf.subarray(1 + n, 1 + n + 64);
    if (!crypto.verify(null, payload, PUB, sig)) return { ok: false, error: "Ключ не подошёл. Проверьте, что скопирован целиком, без лишних букв." };
    const [tag, serial, date, ...rest] = payload.toString("utf8").split("|");
    if (tag !== "MEB1") return { ok: false, error: "Ключ от другой программы." };
    return { ok: true, serial, date, name: rest.join("|") };
  } catch (e) { return { ok: false, error: "Ключ не подошёл. Проверьте, что скопирован целиком." }; }
}

class License {
  constructor(dir) {
    this.file = path.join(dir, "licenziya.json");
    this.sessionStart = Date.now();
    let st = {}; try { st = JSON.parse(fs.readFileSync(this.file, "utf8")); } catch (e) {}
    this.firstLaunch = !st.first;
    if (!st.first) st.first = Date.now();
    st.seen = Math.max(st.seen || 0, Date.now());
    this.st = st; this.save();
  }
  save() { try { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file, JSON.stringify(this.st)); } catch (e) {} }
  status() {
    const now = Date.now();
    if (this.st.key) { const v = verify(this.st.key); if (v.ok) return { state: "pro", name: v.name, now, sessionStart: this.sessionStart }; }
    const t = Math.max(now, this.st.seen || 0); // перевод часов назад пробный период не продлевает
    if (t > (this.st.seen || 0)) { this.st.seen = t; this.save(); }
    const daysLeft = Math.max(0, TRIAL_DAYS - Math.floor((t - this.st.first) / DAY));
    return { state: daysLeft > 0 ? "trial" : "expired", daysLeft, now, sessionStart: this.sessionStart, firstLaunch: this.firstLaunch };
  }
  activate(key) {
    const v = verify(key);
    if (v.ok) { this.st.key = String(key).trim(); this.save(); }
    return v;
  }
}
module.exports = { License, verify, ALPHA };
