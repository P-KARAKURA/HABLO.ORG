// HABLO desktop app (Windows, macOS, Linux).
// It serves the built web app (dist/) from a small local web server and shows it in its own window.
// The local address also receives Google sign-in: the sign-in page opens in the normal browser,
// Google sends the browser back to http://127.0.0.1:47321/auth/callback, and the code goes to the app.
const { app, BrowserWindow, ipcMain, session, shell } = require('electron')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const PORT = 47321 // Must match the redirect URL in Supabase (see README).
const ORIGIN = `http://127.0.0.1:${PORT}`
const DIST = path.join(__dirname, '..', 'dist')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' }

let win = null

const DONE_PAGE = `<!doctype html><meta charset="utf-8"><title>HABLO</title>
<body style="font-family:system-ui;background:#14532d;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center">
<div><h1 style="color:#e0a526">HABLO</h1><p>You are signed in. You can close this tab and go back to the HABLO app.</p></div>`

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, ORIGIN)
      if (url.pathname === '/auth/callback') {
        const code = url.searchParams.get('code')
        const error = url.searchParams.get('error_description') || url.searchParams.get('error')
        win?.webContents.send('hablo:auth-callback', { code, error })
        if (win) {
          if (win.isMinimized()) win.restore()
          win.focus()
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        return res.end(DONE_PAGE)
      }
      // Static files; anything unknown gets index.html.
      let file = path.normalize(path.join(DIST, decodeURIComponent(url.pathname)))
      if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
      fs.createReadStream(file).pipe(res)
    })
    server.once('error', reject)
    server.listen(PORT, '127.0.0.1', () => resolve(server))
  })
}

function createWindow() {
  win = new BrowserWindow({
    width: 460,
    height: 860,
    minWidth: 360,
    minHeight: 600,
    title: 'HABLO',
    backgroundColor: '#14532d',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'preload.cjs') },
  })
  win.loadURL(`${ORIGIN}/`)
  win.on('closed', () => (win = null))

  // Links to other websites open in the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
}

// Only one HABLO window at a time (the local address can only be used once).
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  ipcMain.handle('hablo:open-external', (_event, url) => {
    if (typeof url === 'string' && url.startsWith('https://')) return shell.openExternal(url)
  })

  app.whenReady().then(async () => {
    // The speaking test needs the microphone.
    session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => callback(permission === 'media'))
    try {
      await startServer()
    } catch (err) {
      console.error(`HABLO could not use ${ORIGIN}:`, err.message)
      app.quit()
      return
    }
    createWindow()
    app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow())
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
