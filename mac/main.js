// ElectronMacKit — 將本機網頁（game/index.html）包成 Mac 獨立程式。完全離線，設定寫喺 app.json，用法睇 README.md
const { app, BrowserWindow, Menu, shell, protocol, screen, session } = require('electron');
const path = require('path');
const fs = require('fs');

const C = Object.assign({ title: 'My Web App', appDir: 'MyWebApp', background: '#ffffff', width: 1440, height: 900, minWidth: 640, minHeight: 420, offline: true, beforeClose: '' }, require('./app.json'));
const ROOT = path.join(__dirname, 'game');
const DEV = process.argv.includes('--dev');

app.setName(C.title);
app.setPath('userData', path.join(app.getPath('appData'), C.appDir));      // 存檔同 log：~/Library/Application Support/<appDir>/
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// 用自訂網址 app://game/ 載入檔案（唔用 file://：file:// 嘅圖片會令 canvas／WebGL 貼圖被擋，localStorage 亦唔穩陣）
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json' };
async function serve(req) {
  let p = decodeURIComponent(new URL(req.url).pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
  try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' } }); }
  catch (e) { log('NATIVE-ERROR', '搵唔到檔案 ' + p); return new Response('Not found', { status: 404 }); }
}

// ---- log：<存檔資料夾>/logs/game.log（每次開程式重新寫過，上一次嗰份改名做 game-上次.log）----
let logFile = null, lastMsg = '', repeat = 0;
const write = s => { try { if (logFile) fs.appendFileSync(logFile, s); } catch (e) { } };
function log(tag, msg) {
  const key = tag + '|' + msg; if (key === lastMsg) { repeat++; return; }
  if (repeat) write(`           ↑ 重複 ${repeat} 次\n`); lastMsg = key; repeat = 0;
  const t = new Date(); write(`[${t.toTimeString().slice(0, 8)}.${String(t.getMilliseconds()).padStart(3, '0')}] [${tag}] ${msg}\n`);
}
const logDir = () => path.join(app.getPath('userData'), 'logs');
function startLog() {
  try {
    fs.mkdirSync(logDir(), { recursive: true }); logFile = path.join(logDir(), 'game.log');
    try { fs.renameSync(logFile, path.join(logDir(), 'game-上次.log')); } catch (e) { }
    fs.writeFileSync(logFile, `===== ${C.title} ${app.getVersion()} 啟動 ${new Date().toISOString()} | ${process.platform} ${process.getSystemVersion()} ${process.arch} | Electron ${process.versions.electron} | Chrome ${process.versions.chrome} =====\n`);
  } catch (e) { logFile = null; }
}

// ---- 記住視窗大細同位置 ----
const stFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() {
  let s = {}; try { s = JSON.parse(fs.readFileSync(stFile(), 'utf8')) || {}; } catch (e) { }
  const b = s.bounds, ok = b && [b.x, b.y, b.width, b.height].every(Number.isFinite) && screen.getAllDisplays().some(d => { const a = d.workArea; return b.x + b.width > a.x + 80 && b.x < a.x + a.width - 80 && b.y >= a.y - 10 && b.y < a.y + a.height - 60; });
  if (ok) return s; const a = screen.getPrimaryDisplay().workArea, width = Math.min(C.width, a.width), height = Math.min(C.height, a.height);
  return { bounds: { width, height, x: Math.round(a.x + (a.width - width) / 2), y: Math.round(a.y + (a.height - height) / 2) }, max: s.max, full: s.full };
}
function saveState() { if (!win || win.isDestroyed()) return; try { fs.writeFileSync(stFile(), JSON.stringify({ bounds: win.getNormalBounds(), max: win.isMaximized(), full: win.isFullScreen() })); } catch (e) { } }

// ---- 選單（冇「編輯」選單嘅話，⌘C／⌘V 會用唔到）----
function menu() {
  const mac = process.platform === 'darwin', T = C.title, sep = { type: 'separator' };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ label: T, submenu: [{ role: 'about', label: '關於 ' + T }, sep, { role: 'hide', label: '隱藏 ' + T }, { role: 'hideOthers', label: '隱藏其他' }, { role: 'unhide', label: '全部顯示' }, sep, { role: 'quit', label: '結束 ' + T }] }] : []),
    { label: '編輯', submenu: [{ role: 'undo', label: '還原' }, { role: 'redo', label: '重做' }, sep, { role: 'cut', label: '剪下' }, { role: 'copy', label: '拷貝' }, { role: 'paste', label: '貼上' }, { role: 'selectAll', label: '全選' }] },
    { label: '顯示方式', submenu: [{ role: 'togglefullscreen', label: '全螢幕' }, sep, { label: '重新載入', accelerator: 'CmdOrCtrl+R', click: () => win && reload() }, { label: '開發者工具', accelerator: mac ? 'Alt+Cmd+I' : 'F12', click: () => win && win.webContents.toggleDevTools() }] },
    { label: '視窗', submenu: [{ role: 'minimize', label: '縮到最小' }, { role: 'zoom', label: '縮放' }, sep, { role: 'close', label: '關閉' }] },
    { role: 'help', label: '輔助說明', submenu: [{ label: '打開記錄同存檔資料夾', click: () => shell.openPath(app.getPath('userData')) }, ...(C.links || []).map(q => ({ label: q.label, click: () => shell.openExternal(q.url) }))] }
  ]));
}

// 關視窗／重新載入之前，俾網頁執行一句程式（例如存檔）
const hook = () => C.beforeClose && win && !win.webContents.isCrashed() ? Promise.race([win.webContents.executeJavaScript(C.beforeClose + ';0').catch(() => { }), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
const reload = () => hook().then(() => win && win.webContents.reload());

let win = null, closing = false, quit = false, crashes = 0;
function createWindow() {
  const s = loadState(); closing = false;
  win = new BrowserWindow({ ...s.bounds, minWidth: C.minWidth, minHeight: C.minHeight, title: C.title, backgroundColor: C.background, show: false, fullscreenable: true, acceptFirstMouse: true, ...(process.platform === 'darwin' ? {} : { icon: path.join(__dirname, 'icon.png') }), webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, devTools: true } });
  if (s.max) win.maximize(); if (s.full) win.setFullScreen(true);
  win.once('ready-to-show', () => win && win.show());
  const wc = win.webContents;
  wc.on('console-message', e => { const m = String(e.message || ''); if (!/GPU stall|GL Driver Message/.test(m)) log('JS-' + String(e.level || 'log').toUpperCase(), m); });
  wc.on('did-finish-load', () => log('NATIVE', '網頁載入完成'));
  wc.on('did-fail-load', (e, code, desc, url) => log('NATIVE-ERROR', `載入失敗：${code} ${desc} ${url}`));
  wc.on('render-process-gone', (e, d) => { log('NATIVE-ERROR', `網頁程序結束（${d.reason}）`); if (d.reason !== 'clean-exit' && crashes++ < 3) setTimeout(() => win && win.webContents.reload(), 500); });
  wc.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });      // 外部連結用預設瀏覽器開
  wc.on('will-navigate', (e, url) => { if (!url.startsWith('app://game/')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  wc.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  let t = 0; for (const n of ['resize', 'move', 'enter-full-screen', 'leave-full-screen']) win.on(n, () => { clearTimeout(t); t = setTimeout(saveState, 400); });
  win.on('close', e => { if (closing) return; e.preventDefault(); closing = true; saveState(); hook().then(() => { session.defaultSession.flushStorageData(); if (win) win.close(); }); });
  win.on('closed', () => { win = null; app.quit(); });
  win.loadURL('app://game/index.html'); if (DEV) wc.openDevTools({ mode: 'detach' });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
  app.whenReady().then(() => {
    startLog(); protocol.handle('app', serve);
    const S = session.defaultSession; S.setSpellCheckerEnabled(false); if (process.platform !== 'darwin') S.setSpellCheckerLanguages([]);   // 唔好去 Google 下載拼字字典
    const own = u => String(u || '').startsWith('app://game'), OK = ['fullscreen', 'clipboard-read', 'clipboard-sanitized-write', 'pointerLock', 'screen-wake-lock', 'persistent-storage'];
    S.setPermissionRequestHandler((wc, p, cb, d) => cb(own(d.requestingUrl || wc.getURL()) && OK.includes(p)));               // 相機、咪、位置、通知一律唔俾
    S.setPermissionCheckHandler((wc, p, origin) => own(origin) && OK.includes(p));
    if (C.offline) S.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) => { log('NATIVE', '離線版，擋咗上網要求 ' + d.url.slice(0, 120)); cb({ cancel: true }); });
    app.setAboutPanelOptions({ applicationName: C.title, applicationVersion: app.getVersion(), version: '', copyright: C.copyright || '', credits: C.credits || '' });
    menu(); createWindow();
    app.on('activate', () => { if (!win) createWindow(); });
  });
  app.on('window-all-closed', () => app.quit());
}
process.on('uncaughtException', e => log('NATIVE-ERROR', e.stack || String(e)));
