import { useState } from 'react'
import {
  CHARACTERS, COLORS, BASES, HAIRS, HATS, OUTFITS, SWATCHES,
  characterInfo, isCustomId, lookOf, encodeLook,
} from '../game/characters.js'
import CharacterPreview from './CharacterPreview.jsx'

// 마지막으로 꾸민 캐릭터 (준비된 캐릭터를 골랐다가 다시 '직접 꾸미기'로 와도 이어서 꾸미도록)
const SAVED = 'lik3book.customChar.v1'
const loadSaved = () => {
  try {
    const id = localStorage.getItem(SAVED)
    return isCustomId(id) ? id : null
  } catch {
    return null
  }
}
const save = (id) => {
  try {
    localStorage.setItem(SAVED, id)
  } catch {
    /* 저장소 사용 불가 */
  }
}

const DIRS = ['down', 'left', 'up', 'right']

/** 캐릭터 고르기: 준비된 캐릭터를 그냥 고르거나, 부품과 색을 하나하나 골라 꾸미기 */
export default function CharacterPicker({ charId, onChange }) {
  const [mode, setMode] = useState(isCustomId(charId) ? 'custom' : 'preset')
  const [dir, setDir] = useState(0)
  const info = characterInfo(charId)
  const look = lookOf(charId)

  const startCustom = () => {
    setMode('custom')
    if (!isCustomId(charId)) onChange(loadSaved() || encodeLook(look))
  }
  const set = (patch) => {
    const id = encodeLook({ ...look, ...patch })
    save(id)
    onChange(id)
  }

  const animal = look.base !== 'human'
  const usesAccent = ['dopo', 'hanbok', 'robe'].includes(look.outfit) || (!animal && look.hair === 'braid')

  return (
    <div className="picker">
      <div className={`entry-stage${mode === 'custom' ? ' compact' : ''}`}>
        <button type="button" className="entry-hero" onClick={() => setDir((d) => (d + 1) % 4)} aria-label="돌려 보기" title="눌러서 돌려 보기">
          <CharacterPreview charId={charId} scale={mode === 'custom' ? 4 : 6} dir={DIRS[dir]} />
        </button>
        <div className="entry-hero-text">
          <strong>{info.name}</strong>
          <span>{info.desc}</span>
        </div>
      </div>

      <div className="picker-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'preset'} className={mode === 'preset' ? 'on' : ''} onClick={() => setMode('preset')}>
          골라 입기
        </button>
        <button type="button" role="tab" aria-selected={mode === 'custom'} className={mode === 'custom' ? 'on' : ''} onClick={startCustom}>
          직접 꾸미기
        </button>
      </div>

      {mode === 'preset' ? (
        <fieldset className="char-grid">
          <legend className="sr-only">캐릭터</legend>
          {CHARACTERS.map((c) => (
            <button
              type="button"
              key={c.id}
              className={`char-option${c.id === charId ? ' selected' : ''}`}
              onClick={() => onChange(c.id)}
              aria-pressed={c.id === charId}
              aria-label={c.name}
            >
              <CharacterPreview charId={c.id} scale={3} animate={c.id === charId} />
              <span>{c.name}</span>
            </button>
          ))}
        </fieldset>
      ) : (
        <div className="custom">
          <Row label="종류">
            <Chips list={BASES} value={look.base} onPick={(base) => set({ base, skin: base === 'human' ? 0 : base === 'tiger' ? 12 : 11 })} />
          </Row>
          <Row label={animal ? '털 색' : '피부'}>
            <Swatches list={animal ? SWATCHES.fur : SWATCHES.skin} value={look.skin} onPick={(skin) => set({ skin })} />
          </Row>
          {!animal && (
            <>
              <Row label="머리 모양">
                <Chips list={HAIRS} value={look.hair} onPick={(hair) => set({ hair })} />
              </Row>
              {look.hair !== 'bald' && (
                <Row label="머리 색">
                  <Swatches list={SWATCHES.hairColor} value={look.hairColor} onPick={(hairColor) => set({ hairColor })} />
                </Row>
              )}
            </>
          )}
          <Row label="모자">
            <Chips list={HATS} value={look.hat} onPick={(hat) => set({ hat })} />
          </Row>
          {look.hat === 'knit' && (
            <Row label="모자 색">
              <Swatches list={SWATCHES.cloth} value={look.hatColor} onPick={(hatColor) => set({ hatColor })} />
            </Row>
          )}
          <Row label="옷">
            <Chips list={OUTFITS} value={look.outfit} onPick={(outfit) => set({ outfit })} />
          </Row>
          <Row label="윗옷 색">
            <Swatches list={SWATCHES.cloth} value={look.cloth} onPick={(cloth) => set({ cloth })} />
          </Row>
          <Row label="아래옷 색">
            <Swatches list={SWATCHES.cloth} value={look.bottom} onPick={(bottom) => set({ bottom })} />
          </Row>
          {usesAccent && (
            <Row label="고름·댕기">
              <Swatches list={SWATCHES.cloth} value={look.accent} onPick={(accent) => set({ accent })} />
            </Row>
          )}
          <Row label="목도리">
            <Swatches list={SWATCHES.cloth} value={look.scarf} onPick={(scarf) => set({ scarf })} none />
          </Row>
          <Row label="신발">
            <Swatches list={SWATCHES.shoe} value={look.shoe} onPick={(shoe) => set({ shoe })} />
          </Row>
        </div>
      )}
    </div>
  )
}

function Row({ label, children }) {
  return (
    <div className="cz-row">
      <span className="cz-label">{label}</span>
      <div className="cz-opts">{children}</div>
    </div>
  )
}

function Chips({ list, value, onPick }) {
  return list.map((o) => (
    <button type="button" key={o.id} className={`cz-chip${o.id === value ? ' on' : ''}`} aria-pressed={o.id === value} onClick={() => onPick(o.id)}>
      {o.name}
    </button>
  ))
}

function Swatches({ list, value, onPick, none = false }) {
  return (
    <>
      {none && (
        <button type="button" className={`cz-swatch none${value == null ? ' on' : ''}`} aria-pressed={value == null} aria-label="없음" title="없음" onClick={() => onPick(null)} />
      )}
      {list.map((i) => (
        <button
          type="button"
          key={i}
          className={`cz-swatch${i === value ? ' on' : ''}`}
          style={{ '--sw': COLORS[i] }}
          aria-pressed={i === value}
          aria-label={COLORS[i]}
          onClick={() => onPick(i)}
        />
      ))}
    </>
  )
}
