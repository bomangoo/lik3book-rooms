import { useEffect, useState } from 'react'
import PixelIcon from './PixelIcon.jsx'
import { STATUSES, STATUS_LABEL, STATUS_ICON } from '../game/icons.js'

/**
 * 키보드 행동 메뉴 (Space 로 열림)
 * ↑↓ 고르기 · Space 선택 · Esc 닫기 / 상태 표시는 ←→
 */
export default function ActionMenu({ seated, resumeTitle, status, onSelect, onClose }) {
  const items = [
    resumeTitle ? { id: 'resume', icon: 'bookmark', label: '이어 읽기', sub: resumeTitle } : null,
    { id: 'read', icon: 'book', label: '책 읽기' },
    { id: 'think', icon: 'thought', label: '사색하기' },
    { id: 'chat', icon: 'chat', label: '말하기' },
    { id: 'status', icon: status ? STATUS_ICON[status] : 'face', label: '상태 표시', sub: status ? STATUS_LABEL[status] : null },
    { id: 'people', icon: 'people', label: '함께 있는 사람' },
    { id: 'journal', icon: 'journal', label: '서재지기의 글' },
    seated ? { id: 'stand', icon: 'stand', label: '일어나기' } : null,
  ].filter(Boolean)
  // 상태 고르기: 지금 상태를 다시 고르면 끄기
  const choices = [...STATUSES, ...(status ? [null] : [])]
  const [sel, setSel] = useState(0)
  const [statusMode, setStatusMode] = useState(false)
  const [statusSel, setStatusSel] = useState(() => Math.max(0, STATUSES.indexOf(status)))

  const pick = (s) => onSelect('status', s === status ? null : s)

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key
      if (e.repeat && (k === ' ' || k === 'Enter')) return
      if (statusMode) {
        if (k === 'ArrowRight' || k === 'ArrowDown') setStatusSel((s) => (s + 1) % choices.length)
        else if (k === 'ArrowLeft' || k === 'ArrowUp') setStatusSel((s) => (s - 1 + choices.length) % choices.length)
        else if (k === ' ' || k === 'Enter') pick(choices[statusSel])
        else if (k === 'Escape') setStatusMode(false)
        else return
        e.preventDefault()
        return
      }
      if (k === 'ArrowDown' || k === 'ArrowRight') setSel((s) => (s + 1) % items.length)
      else if (k === 'ArrowUp' || k === 'ArrowLeft') setSel((s) => (s - 1 + items.length) % items.length)
      else if (k === ' ' || k === 'Enter') {
        if (items[sel].id === 'status') setStatusMode(true)
        else onSelect(items[sel].id)
      } else if (k === 'Escape') onClose()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="action-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="action-menu modal" role="menu" aria-label="행동">
        {!statusMode ? (
          items.map((it, i) => (
            <button
              key={it.id}
              role="menuitem"
              className={i === sel ? 'selected' : ''}
              onPointerMove={(e) => e.pointerType === 'mouse' && setSel(i)}
              onClick={() => (it.id === 'status' ? setStatusMode(true) : onSelect(it.id))}
            >
              <span className="cursor" aria-hidden="true">▶</span>
              <PixelIcon name={it.icon} size={22} />
              <span className="am-label">
                {it.label}
                {it.sub && <small>{it.sub}</small>}
              </span>
            </button>
          ))
        ) : (
          <div className="emote-pick">
            {choices.map((s, i) => (
              <button
                key={s || 'off'}
                className={`${i === statusSel ? 'selected' : ''}${s && s === status ? ' on' : ''}`}
                onPointerMove={(e) => e.pointerType === 'mouse' && setStatusSel(i)}
                onClick={() => pick(s)}
                aria-pressed={s ? s === status : undefined}
              >
                <PixelIcon name={s ? STATUS_ICON[s] : 'close'} size={30} />
                <span>{s ? STATUS_LABEL[s] : '상태 끄기'}</span>
              </button>
            ))}
          </div>
        )}
        <p className="key-help">{statusMode ? '← → 고르기 · Space 표시 · Esc 뒤로' : '↑ ↓ 고르기 · Space 선택 · Esc 닫기'}</p>
      </div>
    </div>
  )
}
