// 귀여운 2등신 픽셀 캐릭터 (코드로 직접 그립니다)
import { makeCanvas, painter, outline, mirror, shade } from './pixel.js'

export const SPRITE_W = 20
export const SPRITE_H = 30
/** 스프라이트 안에서 '발 밑' 기준점 */
export const ANCHOR_X = 10
export const ANCHOR_Y = 28
/** 앉은 자세에서 무릎(무릎 위 옷자락)이 시작되는 줄 — 이 아래는 의자 앞에 덮어 그립니다 */
export const LAP_Y = 23

const EYE = '#2a1e24'
const BLUSH = 'rgba(255,110,130,0.5)'
const MOUTH = '#d98a7a'

// ───────────────────────── 꾸미기 부품 ─────────────────────────
/** 색 팔레트 (나만의 캐릭터 코드에는 이 목록의 번호가 담김, 최대 35색) */
export const COLORS = [
  '#ffdcbf', '#f3c39d', '#dca47a', '#b77a50', '#8a5636', // 0~4 피부
  '#2b2230', '#3a2622', '#6b4026', '#a0633a', '#e3b965', '#c9c3cf', '#f7f3ee', '#f4a03a', // 5~12 머리·털
  '#eef1f5', '#fde2a7', '#a7adb5', '#8fc1e3', '#f2c14e', '#d6334a', '#4a6fb5', '#3f8f5a', '#7a4b2a', '#d6453d', '#e85d75', '#9b7ad6', // 13~24 옷
  '#3a2c2a', '#f3e9dc', '#5b4a3e', '#fff4e0', '#5b6f8a', '#2f4a3a', '#f6b8c4', '#7fb8a4', '#8a8f99', '#1f2a44', // 25~34
]

export const BASES = [
  { id: 'human', name: '사람' },
  { id: 'tiger', name: '호랑이' },
  { id: 'rabbit', name: '토끼' },
]
export const HAIRS = [
  { id: 'short', name: '짧은 머리' },
  { id: 'bob', name: '단발' },
  { id: 'braid', name: '댕기 머리' },
  { id: 'long', name: '긴 머리' },
  { id: 'bald', name: '민머리' },
]
export const HATS = [
  { id: 'none', name: '없음' },
  { id: 'gat', name: '갓' },
  { id: 'knit', name: '털모자' },
]
export const OUTFITS = [
  { id: 'dopo', name: '도포' },
  { id: 'hanbok', name: '색동 한복' },
  { id: 'robe', name: '승복' },
  { id: 'sweater', name: '스웨터' },
  { id: 'coat', name: '코트' },
  { id: 'fur', name: '배 무늬' },
]

/** 고를 수 있는 색 (COLORS 번호) */
export const SWATCHES = {
  skin: [0, 1, 2, 3, 4],
  fur: [12, 11, 10, 33, 9, 8, 7, 5],
  hairColor: [5, 6, 7, 8, 9, 10, 11, 22, 23, 24, 19],
  cloth: [13, 26, 14, 17, 12, 22, 18, 23, 24, 16, 19, 34, 20, 21, 15],
  shoe: [25, 27, 7, 26, 28, 29, 5, 18],
}

const SAEKDONG = ['#e85d75', '#ffd166', '#5aa1e3', '#6cc287']

/** 준비된 캐릭터 (그냥 고르기) */
export const CHARACTERS = [
  {
    id: 'doryeong',
    name: '선비 도령',
    desc: '갓을 쓴 책벌레',
    look: { base: 'human', hair: 'short', hat: 'gat', outfit: 'dopo', skin: 0, hairColor: 5, cloth: 13, bottom: 13, accent: 19, shoe: 25, hatColor: 5, scarf: null },
  },
  {
    id: 'nangja',
    name: '댕기 낭자',
    desc: '색동 소매의 시 낭송가',
    look: { base: 'human', hair: 'braid', hat: 'none', outfit: 'hanbok', skin: 0, hairColor: 6, cloth: 14, bottom: 18, accent: 18, shoe: 26, hatColor: 22, scarf: null },
  },
  {
    id: 'monk',
    name: '동자승',
    desc: '산사에서 내려온 꼬마 스님',
    look: { base: 'human', hair: 'bald', hat: 'none', outfit: 'robe', skin: 0, hairColor: 5, cloth: 15, bottom: 15, accent: 21, shoe: 27, hatColor: 22, scarf: null },
  },
  {
    id: 'tiger',
    name: '아기 호랑이',
    desc: '벽난로 앞 낮잠 대장',
    look: { base: 'tiger', hair: 'short', hat: 'none', outfit: 'fur', skin: 12, hairColor: 12, cloth: 12, bottom: 12, accent: 21, shoe: 28, hatColor: 22, scarf: null },
  },
  {
    id: 'rabbit',
    name: '눈토끼',
    desc: '하얀 털의 조용한 독서가',
    look: { base: 'rabbit', hair: 'short', hat: 'none', outfit: 'coat', skin: 11, hairColor: 11, cloth: 16, bottom: 16, accent: 13, shoe: 29, hatColor: 22, scarf: null },
  },
  {
    id: 'snowkid',
    name: '털모자 아이',
    desc: '눈사람을 만들다 들어온 아이',
    look: { base: 'human', hair: 'bob', hat: 'knit', outfit: 'sweater', skin: 0, hairColor: 7, cloth: 17, bottom: 17, accent: 20, shoe: 7, hatColor: 22, scarf: 20 },
  },
]

export const CHARACTER_MAP = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]))

// ── 나만의 캐릭터 코드: 'c.' + 12글자 (부품 4개 + 색 8개, 36진수 한 글자씩) ──
const PARTS = [
  ['base', BASES],
  ['hair', HAIRS],
  ['hat', HATS],
  ['outfit', OUTFITS],
]
const COLOR_KEYS = ['skin', 'hairColor', 'cloth', 'bottom', 'accent', 'shoe', 'hatColor', 'scarf']
const NONE = 'z'
const CUSTOM_RE = /^c\.[0-9a-z]{12}$/

export const isCustomId = (id) => CUSTOM_RE.test(id || '')
export const isCharId = (id) => !!CHARACTER_MAP[id] || isCustomId(id)

export function encodeLook(look) {
  const parts = PARTS.map(([k, list]) => Math.max(0, list.findIndex((o) => o.id === look[k])).toString(36))
  const colors = COLOR_KEYS.map((k) => (look[k] == null ? NONE : look[k].toString(36)))
  return `c.${parts.join('')}${colors.join('')}`
}

function decodeLook(id) {
  const code = id.slice(2)
  const look = {}
  PARTS.forEach(([k, list], i) => (look[k] = (list[parseInt(code[i], 36)] || list[0]).id))
  COLOR_KEYS.forEach((k, i) => {
    const ch = code[PARTS.length + i]
    const n = parseInt(ch, 36)
    look[k] = ch === NONE || !(n < COLORS.length) ? (k === 'scarf' ? null : 0) : n
  })
  return look
}

/** 캐릭터 id → 꾸미기 정보 (준비된 캐릭터든 나만의 캐릭터든) */
export function lookOf(id) {
  if (CHARACTER_MAP[id]) return { ...CHARACTER_MAP[id].look }
  if (isCustomId(id)) return decodeLook(id)
  return { ...CHARACTERS[0].look }
}

/** 이름표에 보일 캐릭터 이름 */
export function characterInfo(id) {
  return CHARACTER_MAP[id] || { id, name: '나만의 캐릭터', desc: '직접 꾸민 모습' }
}

/** 꾸미기 정보 → 그리기에 쓰는 실제 색 */
function paint(look) {
  const col = (i, fallback = 0) => COLORS[i ?? fallback] || COLORS[fallback]
  const animal = look.base !== 'human'
  const skin = col(look.skin)
  const hairStyle = animal ? 'none' : look.hair
  const cloth = col(look.cloth, 13)
  return {
    ...look,
    skin,
    hairStyle,
    hair: animal || hairStyle === 'bald' ? skin : col(look.hairColor, 5),
    cloth,
    clothDark: shade(cloth, -0.2),
    bottom: col(look.bottom, 13),
    accent: col(look.accent, 19),
    shoe: col(look.shoe, 25),
    hatColor: col(look.hatColor, 22),
    scarf: look.scarf == null ? null : col(look.scarf),
    belly: '#fff4e0',
  }
}

const BOOK_COLORS = ['#8b3a3a', '#3a5a8b', '#3f7a4f', '#7a4f8b']

// ───────────────────────── 몸 ─────────────────────────
function head(p, color) {
  p(5, 7, 10, 1, color)
  p(4, 8, 12, 1, color)
  p(3, 9, 14, 8, color)
  p(4, 17, 12, 1, color)
  p(5, 18, 10, 1, color)
}

function saekdongArms(p, xs, ys) {
  for (const x of xs) SAEKDONG.forEach((c, i) => p(x, ys + i, 2, 1, c))
}

function bodyFront(p, c, body, back) {
  const sitting = body === 'sit'
  // 팔
  if (c.outfit === 'hanbok') saekdongArms(p, [4, 14], 19)
  else {
    p(4, 19, 2, 4, c.clothDark)
    p(14, 19, 2, 4, c.clothDark)
  }
  if (sitting) {
    const lap = c.bottom === c.cloth ? c.clothDark : c.bottom
    p(6, 19, 8, 4, c.cloth)
    p(5, 23, 10, 2, lap)
    // 의자 끝에 걸쳐 내려온 다리
    p(6, 25, 3, 1, shade(lap, -0.15))
    p(11, 25, 3, 1, shade(lap, -0.15))
    p(6, 26, 3, 2, c.shoe)
    p(11, 26, 3, 2, c.shoe)
    p(4, 23, 2, 1, c.skin)
    p(14, 23, 2, 1, c.skin)
    return
  }
  p(6, 19, 8, 5, c.cloth)
  p(5, 24, 10, 2, c.bottom)
  p(4, 23, 2, 1, c.skin)
  p(14, 23, 2, 1, c.skin)
  if (body === 'walkA') {
    p(5, 26, 3, 2, c.shoe)
    p(12, 26, 3, 1, c.shoe)
  } else if (body === 'walkB') {
    p(5, 26, 3, 1, c.shoe)
    p(12, 26, 3, 2, c.shoe)
  } else {
    p(6, 26, 3, 2, c.shoe)
    p(11, 26, 3, 2, c.shoe)
  }
  if (!back) clothDetailFront(p, c)
}

function clothDetailFront(p, c) {
  switch (c.outfit) {
    case 'dopo':
      p(8, 19, 1, 1, c.accent)
      p(9, 20, 1, 1, c.accent)
      p(11, 19, 1, 1, c.accent)
      p(10, 20, 1, 1, c.accent)
      p(6, 22, 8, 1, c.accent)
      break
    case 'hanbok':
      p(9, 19, 2, 1, '#ffffff')
      p(10, 20, 1, 3, c.accent)
      p(11, 21, 1, 2, c.accent)
      break
    case 'robe':
      for (const [x, y] of [[6, 19], [7, 20], [8, 21], [10, 21], [12, 20], [13, 19]]) p(x, y, 1, 1, c.accent)
      p(9, 21, 1, 2, c.accent)
      break
    case 'fur':
      p(8, 20, 4, 4, c.belly)
      p(4, 20, 2, 1, shade(c.cloth, -0.7))
      p(14, 20, 2, 1, shade(c.cloth, -0.7))
      break
    case 'coat':
      p(6, 19, 8, 1, '#ffffff')
      p(9, 21, 1, 1, '#ffffff')
      p(9, 23, 1, 1, '#ffffff')
      break
    case 'sweater':
      p(9, 22, 1, 1, shade(c.cloth, -0.5))
      p(9, 24, 1, 1, shade(c.cloth, -0.5))
      break
  }
}

function bodySide(p, c, body) {
  const armX = body === 'walkA' ? 10 : body === 'walkB' ? 8 : 9
  if (body === 'sit') {
    const lap = c.bottom === c.cloth ? c.clothDark : c.bottom
    p(7, 19, 6, 4, c.cloth)
    // 앞으로 뻗은 허벅지 → 의자 끝에서 내려온 종아리와 신발
    p(7, 23, 9, 2, lap)
    p(14, 25, 2, 1, shade(lap, -0.15))
    p(14, 26, 4, 2, c.shoe)
    if (c.outfit === 'hanbok') saekdongArms(p, [9], 19)
    else p(9, 19, 2, 4, c.clothDark)
    p(10, 23, 2, 1, c.skin)
    return
  }
  p(7, 19, 6, 5, c.cloth)
  p(6, 24, 8, 2, c.bottom)
  if (body === 'walkA') {
    p(5, 26, 3, 2, c.shoe)
    p(11, 26, 3, 2, c.shoe)
  } else if (body === 'walkB') {
    p(8, 26, 4, 2, c.shoe)
  } else {
    p(7, 26, 6, 2, c.shoe)
  }
  if (c.outfit === 'hanbok') saekdongArms(p, [armX], 19)
  else p(armX, 19, 2, 4, c.clothDark)
  p(armX, 23, 2, 1, c.skin)
  if (c.outfit === 'fur') p(11, 20, 2, 4, c.belly)
  if (c.outfit === 'dopo') p(7, 22, 6, 1, c.accent)
  if (c.outfit === 'coat') p(7, 19, 6, 1, '#ffffff')
}

// ───────────────────────── 얼굴 ─────────────────────────
function faceDown(p, eyes) {
  if (eyes === 'closed') {
    p(6, 14, 2, 1, EYE)
    p(12, 14, 2, 1, EYE)
  } else {
    p(6, 13, 2, 2, EYE)
    p(12, 13, 2, 2, EYE)
    p(7, 13, 1, 1, '#ffffff')
    p(13, 13, 1, 1, '#ffffff')
  }
  p(5, 16, 2, 1, BLUSH)
  p(13, 16, 2, 1, BLUSH)
}

function faceSide(p, eyes) {
  if (eyes === 'closed') p(12, 14, 2, 1, EYE)
  else {
    p(12, 13, 2, 2, EYE)
    p(13, 13, 1, 1, '#ffffff')
  }
  p(13, 16, 2, 1, BLUSH)
}

// ───────────────────────── 동물 (귀·무늬·꼬리) ─────────────────────────
const ANIMALS = {
  human: {
    down(p, c) {
      p(9, 17, 2, 1, MOUTH)
    },
    up() {},
    side(p, c) {
      if (c.hairStyle === 'bald') p(5, 13, 2, 3, shade(c.skin, -0.05))
    },
  },
  tiger: {
    behind(p, c, dir) {
      const inner = shade(c.skin, -0.2)
      if (dir === 'side') {
        p(5, 4, 4, 4, c.skin)
        p(6, 5, 2, 2, inner)
        p(2, 18, 2, 3, c.skin)
        p(2, 18, 2, 1, shade(c.skin, -0.7))
        p(3, 20, 4, 2, c.skin)
      } else {
        p(3, 4, 4, 5, c.skin)
        p(13, 4, 4, 5, c.skin)
        p(4, 5, 2, 2, inner)
        p(14, 5, 2, 2, inner)
      }
    },
    down(p, c) {
      const s = shade(c.skin, -0.7)
      p(9, 7, 2, 3, s)
      p(6, 8, 1, 2, s)
      p(13, 8, 1, 2, s)
      p(3, 12, 2, 1, s)
      p(15, 12, 2, 1, s)
      p(3, 14, 2, 1, s)
      p(15, 14, 2, 1, s)
      p(7, 15, 6, 3, c.belly)
      p(9, 15, 2, 1, '#5a2c2c')
    },
    up(p, c) {
      const s = shade(c.skin, -0.7)
      p(9, 8, 2, 5, s)
      p(6, 9, 1, 3, s)
      p(13, 9, 1, 3, s)
      p(3, 13, 2, 1, s)
      p(15, 13, 2, 1, s)
    },
    side(p, c) {
      const s = shade(c.skin, -0.7)
      p(6, 8, 1, 3, s)
      p(8, 7, 1, 3, s)
      p(4, 12, 2, 1, s)
      p(4, 14, 2, 1, s)
      p(12, 15, 5, 3, c.belly)
      p(16, 15, 1, 1, '#5a2c2c')
    },
    front(p, c, dir) {
      if (dir === 'up') {
        p(14, 22, 3, 2, c.skin)
        p(16, 19, 2, 4, c.skin)
        p(16, 19, 2, 1, shade(c.skin, -0.7))
        p(16, 21, 2, 1, shade(c.skin, -0.7))
      }
    },
  },
  rabbit: {
    behind(p, c, dir) {
      const inner = '#f6b8c4'
      if (dir === 'side') {
        p(9, 1, 3, 7, shade(c.skin, -0.06))
        p(5, 0, 3, 8, c.skin)
        p(6, 1, 1, 6, inner)
      } else {
        p(5, 0, 3, 8, c.skin)
        p(12, 0, 3, 8, c.skin)
        if (dir === 'down') {
          p(6, 1, 1, 6, inner)
          p(13, 1, 1, 6, inner)
        }
      }
    },
    down(p) {
      p(9, 15, 2, 1, '#f08aa0')
      p(8, 9, 1, 1, '#ffffff')
    },
    up() {},
    side(p) {
      p(16, 15, 1, 1, '#f08aa0')
    },
    front(p, c, dir) {
      if (dir === 'up') p(9, 23, 2, 2, c.skin)
      if (dir === 'side') p(5, 23, 2, 2, c.skin)
    },
  },
}

// ───────────────────────── 머리 모양 ─────────────────────────
function hairTop(p, color, rows = 2) {
  p(5, 7, 10, 1, color)
  p(4, 8, 12, 1, color)
  p(3, 9, 14, rows, color)
}

const HAIR_STYLES = {
  none: { down() {}, up() {}, side() {} },
  short: {
    down(p, c) {
      hairTop(p, c.hair)
      p(3, 11, 2, 3, c.hair)
      p(15, 11, 2, 3, c.hair)
    },
    up(p, c) {
      head(p, c.hair)
    },
    side(p, c) {
      hairTop(p, c.hair)
      p(3, 11, 6, 6, c.hair)
      p(4, 17, 4, 1, c.hair)
    },
  },
  bob: {
    down(p, c) {
      hairTop(p, c.hair, 3)
      p(4, 12, 12, 1, c.hair)
      p(3, 12, 2, 5, c.hair)
      p(15, 12, 2, 5, c.hair)
    },
    up(p, c) {
      head(p, c.hair)
    },
    side(p, c) {
      hairTop(p, c.hair, 3)
      p(3, 12, 6, 6, c.hair)
      p(12, 12, 4, 1, c.hair)
    },
  },
  braid: {
    down(p, c) {
      hairTop(p, c.hair, 3)
      p(3, 12, 4, 1, c.hair)
      p(13, 12, 4, 1, c.hair)
      p(3, 12, 2, 7, c.hair)
      p(15, 12, 2, 7, c.hair)
      p(9, 9, 2, 1, c.skin)
      p(14, 8, 2, 2, shade(c.accent, 0.25))
    },
    up(p, c) {
      head(p, c.hair)
      p(9, 8, 2, 1, shade(c.hair, 0.2))
    },
    side(p, c) {
      hairTop(p, c.hair, 3)
      p(3, 12, 7, 7, c.hair)
      p(12, 12, 4, 1, c.hair)
      p(5, 8, 2, 2, shade(c.accent, 0.25))
    },
    front(p, c, dir) {
      if (dir === 'up') {
        p(9, 19, 2, 6, c.hair)
        p(8, 24, 4, 2, c.accent)
      } else if (dir === 'side') {
        p(4, 19, 2, 4, c.hair)
        p(3, 22, 4, 2, c.accent)
      }
    },
  },
  long: {
    down(p, c) {
      hairTop(p, c.hair, 3)
      p(3, 12, 4, 1, c.hair)
      p(13, 12, 4, 1, c.hair)
      p(3, 12, 2, 10, c.hair)
      p(15, 12, 2, 10, c.hair)
      p(10, 9, 1, 2, shade(c.hair, 0.2))
    },
    up(p, c) {
      head(p, c.hair)
      p(4, 18, 12, 4, c.hair)
      p(5, 22, 10, 1, c.hair)
    },
    side(p, c) {
      hairTop(p, c.hair, 3)
      p(3, 12, 7, 7, c.hair)
      p(4, 19, 5, 3, c.hair)
      p(12, 12, 4, 1, c.hair)
    },
  },
  bald: {
    down(p, c) {
      p(5, 7, 10, 1, shade(c.skin, -0.06))
      p(4, 8, 12, 1, shade(c.skin, -0.06))
      p(6, 9, 2, 1, shade(c.skin, 0.6))
    },
    up(p, c) {
      p(5, 7, 10, 1, shade(c.skin, -0.06))
      p(4, 8, 12, 2, shade(c.skin, -0.06))
      p(7, 9, 2, 1, shade(c.skin, 0.6))
    },
    side(p, c) {
      p(5, 7, 10, 1, shade(c.skin, -0.06))
      p(4, 8, 12, 1, shade(c.skin, -0.06))
      p(9, 9, 2, 1, shade(c.skin, 0.6))
    },
  },
}

// ───────────────────────── 모자·목도리 ─────────────────────────
const HAT_STYLES = {
  none() {},
  gat(p, c, dir) {
    p(6, 1, 8, 7, '#231d27')
    p(7, 2, 1, 5, '#463c4d')
    p(6, 6, 8, 1, '#5b4a52')
    p(0, 8, 20, 1, '#231d27')
    p(1, 9, 18, 1, 'rgba(35,29,39,0.55)')
    if (dir === 'down') {
      p(4, 14, 1, 1, '#c9a86b')
      p(15, 14, 1, 1, '#c9a86b')
      p(5, 17, 1, 1, '#c9a86b')
      p(14, 17, 1, 1, '#c9a86b')
    }
  },
  knit(p, c) {
    p(6, 5, 8, 1, c.hatColor)
    p(4, 6, 12, 1, c.hatColor)
    p(3, 7, 14, 4, c.hatColor)
    p(3, 11, 14, 2, '#f3e9dc')
    for (let x = 4; x < 16; x += 3) p(x, 9, 1, 1, '#f3e9dc')
    p(8, 1, 4, 4, '#ffffff')
  },
}

function scarf(p, c, dir) {
  p(5, 19, 10, 2, c.scarf)
  p(5, 20, 10, 1, shade(c.scarf, -0.25))
  if (dir === 'down') p(12, 21, 2, 3, c.scarf)
  else p(6, 21, 2, 3, c.scarf)
}

function bookFront(p, c, color) {
  p(6, 20, 8, 4, color)
  p(9, 20, 2, 4, '#2b1b1e')
  p(7, 21, 1, 1, '#f5ecd7')
  p(12, 21, 1, 1, '#f5ecd7')
  p(5, 21, 1, 2, c.skin)
  p(14, 21, 1, 2, c.skin)
}

function bookSide(p, c, color) {
  p(12, 19, 4, 4, color)
  p(13, 19, 3, 1, '#f5ecd7')
  p(12, 22, 2, 1, c.skin)
}

/**
 * @param {string} charId
 * @param {'down'|'up'|'side'} dir
 * @param {{body?: 'stand'|'walkA'|'walkB'|'sit', book?: boolean, eyes?: 'open'|'closed'}} opt
 */
function draw(charId, dir, { body = 'stand', book = false, eyes = 'open' } = {}) {
  const c = paint(lookOf(charId))
  const animal = ANIMALS[c.base] || ANIMALS.human
  const hair = HAIR_STYLES[c.hairStyle] || HAIR_STYLES.none
  const canvas = makeCanvas(SPRITE_W, SPRITE_H)
  const ctx = canvas.getContext('2d')
  const p = painter(ctx)
  animal.behind?.(p, c, dir)
  if (dir === 'side') bodySide(p, c, body)
  else bodyFront(p, c, body, dir === 'up')
  head(p, c.skin)
  if (dir === 'down') {
    faceDown(p, eyes)
    animal.down(p, c)
    hair.down(p, c)
  } else if (dir === 'up') {
    animal.up(p, c)
    hair.up(p, c)
  } else {
    faceSide(p, eyes)
    animal.side(p, c)
    hair.side(p, c)
  }
  hair.front?.(p, c, dir)
  animal.front?.(p, c, dir)
  HAT_STYLES[c.hat]?.(p, c, dir)
  if (c.scarf) scarf(p, c, dir)
  if (book) {
    const color = BOOK_COLORS[charId.length % BOOK_COLORS.length]
    if (dir === 'down') bookFront(p, c, color)
    else if (dir === 'side') bookSide(p, c, color)
  }
  return outline(canvas)
}

const cache = new Map()

/**
 * 캐시된 스프라이트를 돌려줍니다.
 * @param {string} charId
 * @param {'down'|'up'|'left'|'right'} dir
 * @param {'stand'|'walkA'|'walkB'|'sit'} body
 * @param {{book?: boolean, eyes?: 'open'|'closed'}} extra
 */
export function getSprite(charId, dir, body = 'stand', extra = {}) {
  const key = `${charId}|${dir}|${body}|${extra.book ? 1 : 0}|${extra.eyes || 'open'}`
  let s = cache.get(key)
  if (!s) {
    const base = dir === 'left' || dir === 'right' ? 'side' : dir
    s = draw(charId, base, { body, ...extra })
    if (dir === 'left') s = mirror(s)
    cache.set(key, s)
  }
  return s
}

const lapCache = new Map()

/** 앉은 스프라이트의 무릎 아래만 잘라낸 것 (의자 앞 레이어 위에 덮어 그려 다리가 보이도록) */
export function getSitLap(charId, dir, extra = {}) {
  const key = `${charId}|${dir}|${extra.book ? 1 : 0}|${extra.eyes || 'open'}`
  let s = lapCache.get(key)
  if (!s) {
    const full = getSprite(charId, dir, 'sit', extra)
    s = makeCanvas(full.width, full.height)
    s.getContext('2d').drawImage(full, 0, LAP_Y, full.width, full.height - LAP_Y, 0, LAP_Y, full.width, full.height - LAP_Y)
    lapCache.set(key, s)
  }
  return s
}
