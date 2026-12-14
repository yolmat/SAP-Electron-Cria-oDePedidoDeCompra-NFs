const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("lopes", {
  openModule: (id) => ipcRenderer.invoke("open-module", id),
  goHome: () => ipcRenderer.invoke("home"),
  getState: () => ipcRenderer.invoke("state"),
  ping: () => ipcRenderer.invoke("ping"),
  importSheet: () => ipcRenderer.invoke("import"),
  downloadTemplate: () => ipcRenderer.invoke("template"),
  process: () => ipcRenderer.invoke("process"),
  exportReport: () => ipcRenderer.invoke("report"),
  onUpdate: (callback) => {
    const listener = (_, data) => callback(data);
    ipcRenderer.on("update", listener);
    return () => ipcRenderer.removeListener("update", listener);
  },
});
