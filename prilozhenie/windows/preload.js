// Мост окна программы к Windows: пробный период, ключ, внешние ссылки. Страницы видят его как window.mebelDesk.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("mebelDesk", {
  license: () => ipcRenderer.invoke("lic:get"),
  activate: key => ipcRenderer.invoke("lic:activate", key),
  openExternal: url => ipcRenderer.invoke("open-external", url),
  quit: () => ipcRenderer.invoke("quit"),
  onMenu: fn => ipcRenderer.on("menu", (e, cmd) => fn(cmd))
});
