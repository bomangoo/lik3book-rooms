// WebSocket 연결 (자동 재접속). 서버가 없으면 '혼자 모드'로 계속 이용할 수 있습니다.

function defaultUrl() {
  const envUrl = import.meta.env.VITE_WS_URL
  if (envUrl) return envUrl
  // GitHub Pages 같은 정적 호스팅에는 실시간 서버가 없으므로 혼자 모드로 동작
  if (import.meta.env.VITE_STATIC_HOST === 'true' || location.hostname.endsWith('github.io')) return null
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${proto}://${location.host}/ws`
}

/**
 * @param {{ getHello: () => object, onMessage: (msg: any) => void, onStatus: (s: 'connecting'|'online'|'offline'|'solo') => void, onFull?: () => void }} opts
 */
export function createConnection({ getHello, onMessage, onStatus, onFull }) {
  let ws = null
  let closed = false
  let retry = 0
  let timer = null
  let queue = []

  const url = defaultUrl()
  if (!url) {
    queueMicrotask(() => onStatus('solo'))
    return { send() {}, close() {} }
  }

  // 무료 호스팅(Render 등)은 잠들어 있을 수 있어 미리 깨워 둠
  try {
    fetch(url.replace(/^ws/, 'http').replace(/\/ws$/, '/health'), { mode: 'no-cors', cache: 'no-store' }).catch(() => {})
  } catch {
    /* 무시 */
  }

  const open = () => {
    if (closed) return
    onStatus('connecting')
    try {
      ws = new WebSocket(url)
    } catch {
      schedule()
      return
    }
    ws.onopen = () => {
      retry = 0
      ws.send(JSON.stringify({ t: 'hello', ...getHello() }))
    }
    ws.onmessage = (ev) => {
      let msg
      try {
        msg = JSON.parse(ev.data)
      } catch {
        return
      }
      // 서재가 가득 참: 다시 붙지 않고 입구로 돌려보냄
      if (msg.t === 'full') {
        closed = true
        clearTimeout(timer)
        ws.close()
        onFull?.()
        return
      }
      if (msg.t === 'welcome') {
        api.myId = msg.id
        onStatus('online')
        for (const m of queue) ws.send(JSON.stringify(m))
        queue = []
      }
      onMessage(msg)
    }
    ws.onclose = () => {
      ws = null
      if (!closed) {
        onStatus('offline')
        schedule()
      }
    }
    ws.onerror = () => ws?.close()
  }

  const schedule = () => {
    clearTimeout(timer)
    const delay = Math.min(6000, 1000 * 2 ** retry++) // 잠든 무료 서버가 깨어나면 빨리 합류하도록 짧게
    timer = setTimeout(open, delay)
  }

  open()

  const api = {
    myId: null,
    send(msg) {
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg))
      else if (msg.t === 'pose') queue = [msg] // 재접속 시 마지막 자세만 전달
    },
    close() {
      closed = true
      clearTimeout(timer)
      ws?.close()
    },
  }
  return api
}
