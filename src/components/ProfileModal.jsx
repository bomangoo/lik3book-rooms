import { useEffect, useState } from 'react'
import CharacterPicker from './CharacterPicker.jsx'

/** 서재 안에서 캐릭터와 이름 바꾸기 (나가지 않고 그 자리에서 바뀜) */
export default function ProfileModal({ profile, onSave, onClose }) {
  const [charId, setCharId] = useState(profile.charId)
  const [name, setName] = useState(profile.name)
  const trimmed = name.trim()
  const changed = trimmed !== profile.name || charId !== profile.charId

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = (e) => {
    e.preventDefault()
    if (!trimmed) return
    if (changed) onSave({ name: trimmed.slice(0, 10), charId })
    else onClose()
  }

  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal profile-modal" role="dialog" aria-modal="true" aria-label="캐릭터·이름 바꾸기" onSubmit={submit}>
        <h2>캐릭터·이름 바꾸기</h2>
        <CharacterPicker charId={charId} onChange={setCharId} />
        <label className="name-field">
          <span>이름</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 10))}
            placeholder="서재에서 불릴 이름 (10자 이내)"
            maxLength={10}
            autoComplete="off"
            enterKeyHint="done"
          />
        </label>
        <div className="pf-actions">
          <button type="button" className="pf-cancel" onClick={onClose}>
            그대로 두기
          </button>
          <button type="submit" className="enter-btn" disabled={!trimmed}>
            바꾸기
          </button>
        </div>
      </form>
    </div>
  )
}
