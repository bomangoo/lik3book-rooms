import { useEffect, useRef, useState } from 'react'
import CharacterPreview from './CharacterPreview.jsx'
import PixelIcon from './PixelIcon.jsx'

const MAX = 200
const NOTE_COLORS = ['yellow', 'pink', 'sky', 'mint']

function noteColor(id) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return NOTE_COLORS[h % NOTE_COLORS.length]
}

function tilt(id) {
  let h = 7
  for (const ch of id) h = (h * 17 + ch.charCodeAt(0)) >>> 0
  return ((h % 7) - 3) * 0.5
}

const fmtDate = (ts) => {
  const d = new Date(ts)
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`
}

/**
 * 방명록: 메모지에 연필로 한마디 남기고, 다른 손님들이 남긴 쪽지를 구경
 * @param {{ entries: any[]|null, online: boolean, wait: number, onWrite: (text: string) => void, onClose: () => void }} props
 */
export default function GuestbookModal({ entries, online, wait, onWrite, onClose }) {
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  const inputRef = useRef(null)
  const trimmed = text.trim()

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (online) inputRef.current?.focus()
  }, [online])

  const submit = (e) => {
    e.preventDefault()
    if (!trimmed || !online || wait > 0) return
    onWrite(trimmed.slice(0, MAX))
    setText('')
    setSent(true)
  }

  const list = entries ? [...entries].reverse() : null

  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="guestbook-modal" role="dialog" aria-modal="true" aria-label="방명록">
        <button className="modal-close" onClick={onClose} aria-label="닫기">
          <PixelIcon name="close" size={20} />
        </button>
        <div className="sm-head">
          <PixelIcon name="journal" size={32} />
          <div>
            <h2>방명록</h2>
            <p>다녀간 흔적을 메모지에 남겨 주세요.</p>
          </div>
        </div>

        <form className="gb-write" onSubmit={submit}>
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value.slice(0, MAX))
              setSent(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e)
            }}
            placeholder={online ? '오늘 서재는 어땠나요? 연필로 한 줄 남겨 주세요' : '서버에 연결되면 방명록을 쓸 수 있어요'}
            maxLength={MAX}
            rows={3}
            disabled={!online}
          />
          <div className="gb-write-foot">
            <span className="gb-count">
              {sent && !trimmed ? '메모지를 붙였어요 ✎' : wait > 0 ? `${Math.ceil(wait / 1000)}초 뒤에 또 쓸 수 있어요` : `${text.length} / ${MAX}`}
            </span>
            <button type="submit" className="primary-btn" disabled={!trimmed || !online || wait > 0}>
              남기기
            </button>
          </div>
        </form>

        <div className="gb-notes">
          {!list ? (
            <p className="gb-empty">{online ? '메모지를 넘겨 보는 중…' : '혼자 모드에서는 방명록을 볼 수 없어요'}</p>
          ) : !list.length ? (
            <p className="gb-empty">아직 아무도 남기지 않았어요. 첫 번째 쪽지를 남겨 주세요!</p>
          ) : (
            list.map((e) => (
              <article key={e.id} className={`gb-note ${noteColor(e.id)}`} style={{ '--tilt': `${tilt(e.id)}deg` }}>
                <p className="gb-text">{e.text}</p>
                <footer>
                  <CharacterPreview charId={e.charId} scale={1} animate={false} />
                  <strong>{e.name}</strong>
                  <time>{fmtDate(e.ts)}</time>
                </footer>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
