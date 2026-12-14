// 방명록 저장소
// - 기본: 서버 폴더의 JSON 파일 (맥미니처럼 디스크가 유지되는 곳)
// - GUESTBOOK_GITHUB_REPO + GUESTBOOK_GITHUB_TOKEN 이 있으면: 저장소의 별도 브랜치에 JSON 으로 보관
//   (Render 무료 서버는 잠들 때 디스크가 비워지므로, 이렇게 해야 방명록이 남아요)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const MAX_ENTRIES = 1000
const SAVE_DELAY = 4000

export function createGuestbook() {
  const repo = process.env.GUESTBOOK_GITHUB_REPO
  const token = process.env.GUESTBOOK_GITHUB_TOKEN
  const store = repo && token
    ? githubStore({ repo, token, branch: process.env.GUESTBOOK_GITHUB_BRANCH || 'guestbook', file: 'guestbook.json' })
    : fileStore(process.env.GUESTBOOK_FILE || path.join(__dirname, 'data', 'guestbook.json'))

  let entries = []
  let timer = null
  let saving = null
  let dirty = false
  // 저장이 잘 되고 있는지 /health 에서 확인할 수 있게
  let lastError = null
  let savedAt = null

  const ready = store
    .load()
    .then((list) => {
      entries = Array.isArray(list) ? list.slice(-MAX_ENTRIES) : []
      console.log(`[guestbook] ${store.name} 에서 ${entries.length}개 불러옴`)
    })
    .catch((err) => {
      lastError = `불러오기 실패: ${err.message}`
      console.error(`[guestbook] 불러오기 실패 (${store.name}):`, err.message)
    })

  const flush = async () => {
    timer = null
    if (saving) {
      dirty = true
      return
    }
    saving = store
      .save(entries)
      .then(() => {
        lastError = null
        savedAt = new Date().toISOString()
      })
      .catch((err) => {
        lastError = `저장 실패: ${err.message}`
        console.error(`[guestbook] 저장 실패 (${store.name}):`, err.message)
      })
    await saving
    saving = null
    if (dirty) {
      dirty = false
      flush()
    }
  }

  return {
    ready,
    storeName: store.name,
    status: () => ({ store: store.name, entries: entries.length, savedAt, lastError }),
    /** 최근 글 (오래된 것 → 새것) */
    list: (n = 120) => entries.slice(-n),
    add(entry) {
      entries = [...entries, entry].slice(-MAX_ENTRIES)
      clearTimeout(timer)
      timer = setTimeout(flush, SAVE_DELAY)
    },
  }
}

function fileStore(file) {
  return {
    name: `파일 ${path.relative(process.cwd(), file)}`,
    async load() {
      try {
        return JSON.parse(await fs.promises.readFile(file, 'utf8'))
      } catch (err) {
        if (err.code === 'ENOENT') return []
        throw err
      }
    },
    async save(list) {
      await fs.promises.mkdir(path.dirname(file), { recursive: true })
      const tmp = `${file}.tmp`
      await fs.promises.writeFile(tmp, JSON.stringify(list, null, 1))
      await fs.promises.rename(tmp, file)
    },
  }
}

function githubStore({ repo, token, branch, file }) {
  const api = `https://api.github.com/repos/${repo}`
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'lik3book-rooms',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  let sha = null

  const call = async (url, init = {}) => {
    const res = await fetch(url, { ...init, headers: { ...headers, ...init.headers } })
    const body = res.status === 204 ? null : await res.json().catch(() => null)
    return { status: res.status, body }
  }

  const read = async () => {
    const { status, body } = await call(`${api}/contents/${file}?ref=${encodeURIComponent(branch)}`)
    if (status === 404) {
      sha = null
      return []
    }
    if (status !== 200) throw new Error(`GitHub ${status}: ${body?.message}`)
    sha = body.sha
    return JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'))
  }

  // 방명록 브랜치가 없으면 기본 브랜치에서 새로 만듦
  const ensureBranch = async () => {
    const ref = await call(`${api}/git/ref/heads/${encodeURIComponent(branch)}`)
    if (ref.status === 200) return
    const info = await call(api)
    const base = await call(`${api}/git/ref/heads/${encodeURIComponent(info.body?.default_branch || 'main')}`)
    if (base.status !== 200) throw new Error(`기본 브랜치를 찾지 못함 (${base.status})`)
    const made = await call(`${api}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: base.body.object.sha }),
    })
    if (made.status !== 201 && made.status !== 422) throw new Error(`브랜치 만들기 실패 (${made.status}): ${made.body?.message}`)
  }

  return {
    name: `GitHub ${repo}@${branch}/${file}`,
    load: read,
    async save(list) {
      const content = Buffer.from(JSON.stringify(list, null, 1)).toString('base64')
      for (let attempt = 0; attempt < 3; attempt++) {
        const { status, body } = await call(`${api}/contents/${file}`, {
          method: 'PUT',
          body: JSON.stringify({ message: `방명록 ${list.length}개`, content, branch, ...(sha ? { sha } : {}) }),
        })
        if (status === 200 || status === 201) {
          sha = body.content.sha
          return
        }
        if (status === 404 || (status === 422 && /branch/i.test(body?.message || ''))) await ensureBranch()
        else if (status === 409 || status === 422) await read() // 다른 곳에서 바뀌었으면 최신 sha 로 다시
        else throw new Error(`GitHub ${status}: ${body?.message}`)
      }
      throw new Error('여러 번 시도했지만 저장하지 못함')
    },
  }
}
