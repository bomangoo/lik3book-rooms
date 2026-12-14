// 라이크북 서재 실시간 서버
// - 정적 파일(dist) 서빙 + WebSocket(/ws) 으로 방 안 사람들의 위치/자세/대화를 중계합니다.
// - 모두 한 서재에 머물고, 최대 인원(MAX_CONNECTIONS, 기본 100명)이 차면 새로 오는 사람에게 'full' 을 알립니다.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { createGuestbook } from './guestbook.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(__dirname, '../dist')
const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '0.0.0.0'
// 접속을 허용할 웹사이트 주소 (쉼표로 구분). 비워 두면 어디서든 접속 가능.
// 예: ALLOWED_ORIGINS=https://bomangoo.github.io,http://localhost:5173
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean)
// 서재에 함께 머물 수 있는 최대 인원 (화면에는 보이지 않음)
const MAX_PLAYERS = Number(process.env.MAX_CONNECTIONS || 100)
// 가득 찼다는 안내를 받을 수 있도록 연결 자체는 조금 더 받아 줌
const MAX_SOCKETS = MAX_PLAYERS + 20
const MAP_W = 24
const MAP_H = 16
const CHARACTER_IDS = new Set(['doryeong', 'nangja', 'monk', 'tiger', 'rabbit', 'snowkid'])
// 직접 꾸민 캐릭터: 'c.' + 부품·색 번호 12글자
const isCharId = (id) => CHARACTER_IDS.has(id) || /^c\.[0-9a-z]{12}$/.test(String(id ?? ''))
const POSES = new Set(['stand', 'sit', 'read', 'think'])
const DIRS = new Set(['down', 'up', 'left', 'right'])
const EMOTE_IDS = new Set(['wave', 'tea', 'heart', 'sparkle', 'sleep'])
const STATUS_IDS = new Set(['reading', 'rest', 'coffee', 'nap'])
const PET_IDS = new Set(['cat', 'dog'])

/** @type {Map<string, any>} id -> player (모두 한 서재에 머묾) */
const players = new Map()
/** 최근 대화 (새로 들어온 사람에게 보여 줌, 메모리에만 두고 서재가 비면 지움) */
let history = []
const HISTORY_SIZE = 30
const CHAT_MAX = 120
/** 방명록 (서재가 비어도 남음) */
const guestbook = createGuestbook()
const GUESTBOOK_MAX = 200
const GUESTBOOK_GAP = 20000 // 한 사람이 연달아 쓰지 못하도록 (ms)
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, n)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (url.pathname === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ ok: true, people: players.size, guestbook: guestbook.status() }))
    return
  }
  serveStatic(url.pathname, res)
})

function serveStatic(pathname, res) {
  if (!fs.existsSync(DIST)) {
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('라이크북 서재 서버가 실행 중입니다. (개발 중에는 vite 개발 서버로 접속하세요)')
    return
  }
  let file = path.normalize(path.join(DIST, decodeURIComponent(pathname)))
  if (!file.startsWith(DIST)) {
    res.writeHead(403)
    res.end()
    return
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
  const ext = path.extname(file)
  const headers = { 'content-type': MIME[ext] || 'application/octet-stream' }
  if (file.includes(`${path.sep}assets${path.sep}`)) headers['cache-control'] = 'public, max-age=31536000, immutable'
  res.writeHead(200, headers)
  fs.createReadStream(file).pipe(res)
}

const wss = new WebSocketServer({
  server,
  path: '/ws',
  maxPayload: 4 * 1024,
  verifyClient: ({ origin }, done) => {
    if (wss.clients.size >= MAX_SOCKETS) return done(false, 503, 'busy')
    if (ALLOWED_ORIGINS.length && !ALLOWED_ORIGINS.includes(origin)) return done(false, 403, 'origin not allowed')
    done(true)
  },
})

function broadcast(msg, exceptId) {
  const data = JSON.stringify(msg)
  for (const p of players.values()) {
    if (p.id !== exceptId && p.ws.readyState === 1) p.ws.send(data)
  }
}

function publicPlayer(p) {
  return { id: p.id, name: p.name, charId: p.charId, x: p.x, y: p.y, dir: p.dir, pose: p.pose, activity: p.activity, status: p.status }
}

function cleanName(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim()
    .slice(0, 10) || '나그네'
}

const clampInt = (v, min, max) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)))

wss.on('connection', (ws) => {
  /** @type {any} */
  let me = null
  let lastChat = 0
  let lastNote = 0
  ws.isAlive = true
  ws.on('pong', () => (ws.isAlive = true))

  const send = (msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg))

  ws.on('message', (raw) => {
    let msg
    try {
      msg = JSON.parse(raw.toString())
    } catch {
      return
    }
    if (!msg || typeof msg !== 'object') return

    if (msg.t === 'hello' && !me) {
      if (players.size >= MAX_PLAYERS) {
        send({ t: 'full' })
        ws.close()
        return
      }
      me = {
        id: randomUUID().slice(0, 8),
        ws,
        name: cleanName(msg.name),
        charId: isCharId(msg.charId) ? msg.charId : 'doryeong',
        x: clampInt(msg.x ?? 11, 0, MAP_W - 1),
        y: clampInt(msg.y ?? 14, 0, MAP_H - 1),
        dir: DIRS.has(msg.dir) ? msg.dir : 'up',
        pose: POSES.has(msg.pose) ? msg.pose : 'stand',
        activity: null,
        status: STATUS_IDS.has(msg.status) ? msg.status : null,
      }
      players.set(me.id, me)
      send({
        t: 'welcome',
        id: me.id,
        players: [...players.values()].filter((p) => p.id !== me.id).map(publicPlayer),
        history,
      })
      broadcast({ t: 'join', player: publicPlayer(me) }, me.id)
      return
    }
    if (!me) return

    switch (msg.t) {
      case 'move': {
        me.x = clampInt(msg.x, 0, MAP_W - 1)
        me.y = clampInt(msg.y, 0, MAP_H - 1)
        if (DIRS.has(msg.dir)) me.dir = msg.dir
        me.pose = 'stand'
        broadcast({ t: 'move', id: me.id, x: me.x, y: me.y, dir: me.dir }, me.id)
        break
      }
      case 'pose': {
        if (!POSES.has(msg.pose)) return
        me.pose = msg.pose
        if (DIRS.has(msg.dir)) me.dir = msg.dir
        if (msg.x != null) me.x = clampInt(msg.x, 0, MAP_W - 1)
        if (msg.y != null) me.y = clampInt(msg.y, 0, MAP_H - 1)
        broadcast({ t: 'pose', id: me.id, pose: me.pose, dir: me.dir, x: me.x, y: me.y }, me.id)
        break
      }
      case 'chat': {
        const now = Date.now()
        if (now - lastChat < 800) return
        lastChat = now
        const text = clean(msg.text, CHAT_MAX)
        if (!text) return
        const entry = { id: me.id, name: me.name, charId: me.charId, text, ts: now }
        history = [...history, entry].slice(-HISTORY_SIZE)
        broadcast({ t: 'chat', ...entry }, me.id)
        break
      }
      case 'profile': {
        // 서재 안에서 캐릭터·이름 바꾸기
        const name = cleanName(msg.name)
        const charId = isCharId(msg.charId) ? msg.charId : me.charId
        if (name === me.name && charId === me.charId) return
        me.name = name
        me.charId = charId
        broadcast({ t: 'profile', id: me.id, name, charId }, me.id)
        break
      }
      case 'activity': {
        // 지금 하는 일: { kind: 'read', item, title } | { kind: 'think' } | null
        const a = msg.activity
        me.activity =
          a && a.kind === 'read' ? { kind: 'read', item: clean(a.item, 80), title: clean(a.title, 60) } : a && a.kind === 'think' ? { kind: 'think' } : null
        broadcast({ t: 'activity', id: me.id, activity: me.activity }, me.id)
        break
      }
      case 'status': {
        // 머리 위 상태 표시: 독서중 · 휴식중 · 커피타임 · 낮잠시간 (null 이면 끔)
        const status = STATUS_IDS.has(msg.status) ? msg.status : null
        if (status === me.status) return
        me.status = status
        broadcast({ t: 'status', id: me.id, status }, me.id)
        break
      }
      case 'wave': {
        // 특정 사람에게 인사
        const now = Date.now()
        if (now - lastChat < 800) return
        lastChat = now
        const to = players.get(String(msg.to ?? ''))
        if (!to) return
        broadcast({ t: 'wave', id: me.id, to: to.id }, me.id)
        break
      }
      case 'guestbook:list': {
        guestbook.ready.then(() => send({ t: 'guestbook', entries: guestbook.list() }))
        break
      }
      case 'guestbook:write': {
        const now = Date.now()
        if (now - lastNote < GUESTBOOK_GAP) {
          send({ t: 'guestbook:wait', ms: GUESTBOOK_GAP - (now - lastNote) })
          return
        }
        // 줄바꿈은 살리고 나머지 제어 문자만 걸러 냄
        const text = String(msg.text ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, GUESTBOOK_MAX)
        if (!text) return
        lastNote = now
        const entry = { id: randomUUID().slice(0, 8), name: me.name, charId: me.charId, text, ts: now }
        guestbook.add(entry)
        const data = JSON.stringify({ t: 'guestbook:new', entry, by: me.id })
        for (const p of players.values()) if (p.ws.readyState === 1) p.ws.send(data)
        break
      }
      case 'pet': {
        // 서재 고양이·강아지 쓰다듬기
        const now = Date.now()
        if (now - lastChat < 800) return
        lastChat = now
        const pet = String(msg.pet ?? '')
        if (!PET_IDS.has(pet)) return
        broadcast({ t: 'pet', id: me.id, pet }, me.id)
        break
      }
      case 'emote': {
        const emote = String(msg.emote ?? '')
        if (!EMOTE_IDS.has(emote)) return
        broadcast({ t: 'emote', id: me.id, emote }, me.id)
        break
      }
    }
  })

  ws.on('close', () => {
    if (!me) return
    players.delete(me.id)
    broadcast({ t: 'leave', id: me.id })
    if (players.size === 0) history = []
    me = null
  })
})

// 끊긴 연결 정리
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate()
      continue
    }
    ws.isAlive = false
    ws.ping()
  }
}, 25000)
wss.on('close', () => clearInterval(heartbeat))

server.listen(PORT, HOST, () => {
  console.log(`[winter-library] http://localhost:${PORT}  (ws: /ws, 최대 ${MAX_PLAYERS}명)`)
  console.log(`[winter-library] 허용된 사이트: ${ALLOWED_ORIGINS.length ? ALLOWED_ORIGINS.join(', ') : '모두'}`)
})
