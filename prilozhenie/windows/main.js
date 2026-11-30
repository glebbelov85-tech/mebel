// Мебельщик Pro для Windows: окно с инструментами (папка www/), пробный период 14 дней и ключ Pro.
"use strict";
const { app, BrowserWindow, protocol, net, shell, ipcMain, Menu, session, dialog } = require("electron");
const path = require("path"), { pathToFileURL } = require("url");
const { License } = require("./license");

const WWW = path.join(__dirname, "www");
const HOME = "app://mebelshik/konstruktor/";
const BUY = "https://glebbelov85.gitverse.site/soft/mebelshik.html";
app.setName("Мебельщик Pro");
app.setAppUserModelId("ru.naumov.mebelshik.pro");

// свой адрес app://mebelshik/ - как обычный сайт: работают модули, хранилище браузера, загрузка файлов
protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }
let win = null, lic = null;

function isExternal(u) { try { const x = new URL(u); return x.protocol !== "app:" && /^(https?|mailto|tel|whatsapp|tg):$/.test(x.protocol); } catch (e) { return false; } }

function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 380, minHeight: 500, show: false,
    title: "Мебельщик Pro", backgroundColor: "#24302c", icon: path.join(__dirname, "build", "icon.ico"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, spellcheck: false }
  });
  win.once("ready-to-show", () => win.show());
  win.on("page-title-updated", e => { e.preventDefault(); win.setTitle("Мебельщик Pro"); });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternal(url)) shell.openExternal(url);
    return { action: url.startsWith("app://") ? "allow" : "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("app://")) { e.preventDefault(); if (isExternal(url)) shell.openExternal(url); } });
  win.loadURL(HOME);
}

function menu() {
  const send = cmd => () => win && win.webContents.send("menu", cmd);
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: "Программа", submenu: [
      { label: "Главная", accelerator: "Alt+Home", click: () => win && win.loadURL(HOME) },
      { label: "Назад", accelerator: "Alt+Left", click: () => win && win.webContents.navigationHistory.canGoBack() && win.webContents.navigationHistory.goBack() },
      { type: "separator" },
      { label: "Ввести ключ Pro", click: send("key") },
      { label: "Купить ключ", click: () => shell.openExternal(BUY) },
      { type: "separator" },
      { label: "Выход", role: "quit" }
    ] },
    { label: "Правка", submenu: [{ role: "undo", label: "Отменить" }, { role: "redo", label: "Повторить" }, { type: "separator" }, { role: "cut", label: "Вырезать" }, { role: "copy", label: "Копировать" }, { role: "paste", label: "Вставить" }, { role: "selectAll", label: "Выделить всё" }] },
    { label: "Вид", submenu: [
      { role: "zoomIn", label: "Крупнее", accelerator: "CmdOrCtrl+=" }, { role: "zoomOut", label: "Мельче" }, { role: "resetZoom", label: "Обычный размер" },
      { type: "separator" }, { role: "togglefullscreen", label: "Во весь экран" }, { role: "reload", label: "Обновить страницу" }
    ] },
    { label: "Справка", submenu: [
      { label: "Написать в поддержку", click: () => shell.openExternal("mailto:g_belov85@mail.ru?subject=" + encodeURIComponent("Мебельщик Pro " + app.getVersion())) },
      { label: "Сайт программы", click: () => shell.openExternal(BUY) },
      { label: "О программе", click: () => {
        const s = lic.status();
        dialog.showMessageBox(win, { type: "info", title: "О программе", message: "Мебельщик Pro " + app.getVersion(),
          detail: (s.state === "pro" ? "Активирована" + (s.name ? " на имя " + s.name : "") : s.state === "trial" ? "Пробный период: осталось дней - " + s.daysLeft : "Пробный период закончился") + "\n\nЗамер, расчёт, КП и договор, раскрой и учёт заказов для мебельщика.\nВаши данные хранятся только на этом компьютере.\n\n© 2026 Наумов.soft\nПоддержка: g_belov85@mail.ru" });
      } }
    ] }
  ]));
}

app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  lic = new License(app.getPath("userData"));
  protocol.handle("app", req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html";
    const file = path.normalize(path.join(WWW, p));
    if (!file.startsWith(WWW)) return new Response("нет", { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  // скачивание (PDF, Excel, файл заказа): окно "Сохранить как" в папку "Документы"
  session.defaultSession.on("will-download", (e, item) => {
    item.setSaveDialogOptions({ title: "Сохранить файл", defaultPath: path.join(app.getPath("documents"), item.getFilename()) });
  });
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === "clipboard-sanitized-write" || perm === "clipboard-read" || perm === "fullscreen"));
  ipcMain.handle("lic:get", () => lic.status());
  ipcMain.handle("lic:activate", (e, key) => lic.activate(key));
  ipcMain.handle("open-external", (e, url) => { if (isExternal(url)) shell.openExternal(url); });
  ipcMain.handle("quit", () => app.quit());
  menu();
  createWindow();
});
app.on("window-all-closed", () => app.quit());
