import { useState } from 'react'
import { CHARACTERS, isCharId } from '../game/characters.js'
import CharacterPicker from './CharacterPicker.jsx'
import Snowfall from './Snowfall.jsx'

export default function EntryScreen({ onEnter, initial = null, full = false, onDismissFull }) {
  const [charId, setCharId] = useState(isCharId(initial?.charId) ? initial.charId : CHARACTERS[0].id)
  const [name, setName] = useState(initial?.name || '')
  const trimmed = name.trim()

  const submit = (e) => {
    e.preventDefault()
    if (!trimmed) return
    onEnter({ name: trimmed.slice(0, 10), charId })
  }

  return (
    <div className="entry">
      <Snowfall />
      <form className="entry-card" onSubmit={submit}>
        <header className="entry-head">
          <p className="entry-kicker">❄ 눈 내리는 밤의 산방 ❄</p>
          <h1>라이크북 서재</h1>
          <p className="entry-sub">벽난로 곁에서 책을 읽고, 조용히 사색하다 가세요.</p>
        </header>

        <CharacterPicker charId={charId} onChange={setCharId} />

        <label className="name-field">
          <span>이름</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 10))}
            placeholder="서재에서 불릴 이름 (10자 이내)"
            maxLength={10}
            autoComplete="off"
            enterKeyHint="go"
          />
        </label>

        <button className="enter-btn" type="submit" disabled={!trimmed}>
          서재에 들어가기
        </button>
        <p className="entry-note">캐릭터와 이름은 이 브라우저에 기억되어, 다시 오면 바로 입장해요.</p>
      </form>

      {full && (
        <div className="modal-backdrop">
          <div className="full-alert" role="alertdialog" aria-modal="true" aria-labelledby="full-title">
            <h2 id="full-title">지금은 들어갈 수 없어요</h2>
            <p>서재에 사람이 가득 찼어요.<br />조금 뒤에 다시 들러 주세요.</p>
            <button className="enter-btn" type="button" onClick={onDismissFull} autoFocus>
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
