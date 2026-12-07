// 서재를 돌아다니는 고양이와 강아지(흰 말티즈)
// 움직임은 시계로 정해지는 일정표를 따르므로, 서버 없이도 모두의 화면에서 같은 곳을 거닙니다.
import { makeCanvas, painter, outline, mirror } from './pixel.js'
import { TILE, COLS, ROWS, isWalkable } from './map.js'
import { findPath } from './pathfind.js'

/** 스프라이트 크기와 발 밑 기준점 */
export const PET_W = 18
export const PET_H = 14
export const PET_ANCHOR_X = 9
export const PET_ANCHOR_Y = 13

const OUT = '#1c1214'

// ───────────────────────── 그림 ─────────────────────────
const CAT = { fur: '#3a3534', light: '#57504e', eye: '#f2c14e', nose: '#d98a7a', sleepEye: '#7a706c' }
const DOG = { fur: '#fbf8f2', shade: '#e6ddd2', ear: '#eadbc8', eye: '#2a1e24', tongue: '#f08aa0', bow: '#f39bb0' }

/** 오른쪽을 바라보는 그림. (1px 외곽선 자리를 위해 한 칸 띄워 그림) */
const DRAW = {
  cat: {
    walkA(p) {
      catBody(p)
      p(3, 9, 1, 2, CAT.fur)
      p(5, 9, 1, 1, CAT.fur)
      p(9, 9, 1, 1, CAT.fur)
      p(11, 9, 1, 2, CAT.fur)
    },
    walkB(p) {
      catBody(p)
      p(4, 9, 1, 1, CAT.fur)
      p(5, 9, 1, 2, CAT.fur)
      p(9, 9, 1, 2, CAT.fur)
      p(10, 9, 1, 1, CAT.fur)
    },
    sit(p) {
      // 꼬리를 발 앞에 감고 앉은 모습
      p(3, 6, 6, 5, CAT.fur)
      p(4, 5, 4, 1, CAT.fur)
      p(7, 4, 4, 7, CAT.fur)
      p(7, 0, 5, 5, CAT.fur)
      p(7, -1, 1, 1, CAT.fur)
      p(11, -1, 1, 1, CAT.fur)
      p(4, 5, 3, 1, CAT.light)
      p(10, 2, 1, 1, CAT.eye)
      p(12, 3, 1, 1, CAT.fur)
      p(12, 3, 1, 1, CAT.nose)
      p(1, 9, 2, 2, CAT.fur)
      p(2, 10, 9, 1, CAT.fur)
      p(9, 9, 1, 2, CAT.light)
    },
    sleep(p) {
      // 동그랗게 말고 잠든 모습
      p(3, 6, 10, 5, CAT.fur)
      p(4, 5, 8, 1, CAT.fur)
      p(5, 5, 5, 1, CAT.light)
      p(10, 5, 4, 5, CAT.fur)
      p(10, 4, 1, 1, CAT.fur)
      p(13, 4, 1, 1, CAT.fur)
      p(11, 7, 2, 1, CAT.sleepEye)
      p(2, 9, 2, 2, CAT.fur)
      p(3, 10, 8, 1, CAT.light)
    },
  },
  dog: {
    walkA(p) {
      dogBody(p)
      for (const x of [3, 6, 9, 12]) p(x, 10, 1, 1, DOG.fur)
    },
    walkB(p) {
      dogBody(p)
      for (const x of [4, 7, 10, 11]) p(x, 10, 1, 1, DOG.fur)
    },
    // 앉을 때는 정면을 보고 꼬리를 흔듦
    sitA(p) {
      dogFront(p)
      p(12, 5, 2, 2, DOG.fur)
    },
    sitB(p) {
      dogFront(p)
      p(12, 7, 2, 2, DOG.fur)
    },
    sleep(p) {
      // 엎드려 쉬는 모습
      p(1, 6, 3, 2, DOG.fur)
      p(3, 6, 9, 5, DOG.fur)
      p(4, 5, 6, 1, DOG.fur)
      p(3, 10, 9, 1, DOG.shade)
      p(9, 3, 6, 7, DOG.fur)
      p(10, 2, 4, 1, DOG.fur)
      p(15, 6, 1, 2, DOG.fur)
      p(9, 4, 2, 6, DOG.ear)
      p(12, 6, 2, 1, DOG.eye)
      p(15, 6, 1, 1, DOG.eye)
      p(12, 2, 2, 1, DOG.bow)
    },
  },
}

function catBody(p) {
  // 꼬리 → 몸 → 머리
  p(1, 1, 1, 4, CAT.fur)
  p(2, 4, 1, 2, CAT.fur)
  p(3, 5, 9, 4, CAT.fur)
  p(4, 5, 6, 1, CAT.light)
  p(10, 2, 4, 5, CAT.fur)
  p(10, 1, 1, 1, CAT.fur)
  p(13, 1, 1, 1, CAT.fur)
  p(14, 4, 1, 2, CAT.fur)
  p(12, 3, 1, 1, CAT.eye)
  p(14, 4, 1, 1, CAT.nose)
}

function dogBody(p) {
  // 복슬복슬한 꼬리 → 땅까지 늘어진 털 → 동그란 머리와 늘어진 귀
  p(1, 3, 3, 2, DOG.fur)
  p(2, 2, 2, 1, DOG.fur)
  p(3, 5, 9, 5, DOG.fur)
  p(3, 9, 9, 1, DOG.shade)
  p(9, 0, 6, 6, DOG.fur)
  p(10, -1, 4, 1, DOG.fur)
  p(15, 3, 1, 2, DOG.fur)
  p(9, 1, 2, 6, DOG.ear)
  p(13, 2, 1, 1, DOG.eye)
  p(15, 3, 1, 1, DOG.eye)
  p(14, 5, 1, 1, DOG.tongue)
  p(12, -1, 2, 1, DOG.bow)
}

function dogFront(p) {
  p(4, 6, 8, 5, DOG.fur)
  p(5, 10, 2, 1, DOG.shade)
  p(9, 10, 2, 1, DOG.shade)
  p(4, 0, 8, 6, DOG.fur)
  p(5, -1, 6, 1, DOG.fur)
  p(3, 1, 2, 6, DOG.ear)
  p(11, 1, 2, 6, DOG.ear)
  p(6, 2, 1, 2, DOG.eye)
  p(9, 2, 1, 2, DOG.eye)
  p(7, 4, 2, 1, DOG.eye)
  p(7, 5, 2, 1, DOG.tongue)
  p(7, -1, 2, 1, DOG.bow)
}

const spriteCache = new Map()

/** @param {'cat'|'dog'} kind @param {string} frame @param {'left'|'right'} dir */
export function getPetSprite(kind, frame, dir) {
  const key = `${kind}|${frame}|${dir}`
  let s = spriteCache.get(key)
  if (!s) {
    const c = makeCanvas(PET_W, PET_H)
    const raw = painter(c.getContext('2d'))
    DRAW[kind][frame]((x, y, w, h, col) => raw(x + 1, y + 2, w, h, col))
    s = outline(c, OUT)
    if (dir === 'left') s = mirror(s)
    spriteCache.set(key, s)
  }
  return s
}

// ───────────────────────── 움직임 일정 ─────────────────────────
const WALKABLE = []
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (isWalkable(x, y)) WALKABLE.push([x, y])
const only = (tiles) => tiles.filter(([x, y]) => isWalkable(x, y))

export const PETS = [
  {
    id: 'cat',
    kind: 'cat',
    seed: 17,
    slot: 16, // 초마다 한 번 다음 할 일을 정함
    speed: 2.1, // 타일/초
    moveChance: 0.45,
    // 벽난로 앞, 창가, 빈백 옆, 책 읽는 구석을 좋아함
    favorites: only([[11, 4], [12, 4], [10, 4], [13, 4], [7, 4], [16, 4], [17, 10], [3, 13], [12, 9], [21, 7]]),
    lines: ['야옹', '냐아~', '골골골…'],
  },
  {
    id: 'dog',
    kind: 'dog',
    name: '감자', // 대화창에서 이름을 부르면 달려옴
    seed: 91,
    slot: 11,
    speed: 2.8,
    moveChance: 0.7,
    favorites: only([[11, 13], [12, 13], [12, 5], [8, 9], [16, 11], [5, 12], [20, 6]]),
    lines: ['멍!', '왈왈!', '킁킁…'],
    callLines: ['멍멍!', '왈!', '헥헥…'],
  },
]

function hash(a, b) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  return (h >>> 0) / 4294967296
}

function spotFor(pet, k) {
  const list = hash(k, pet.seed + 1) < 0.55 ? pet.favorites : WALKABLE
  return list[Math.floor(hash(k, pet.seed + 2) * list.length)]
}

/** k 번째 일정에서 마지막으로 자리를 옮기기로 한 일정 */
function lastMove(pet, k) {
  for (let j = k; j > k - 12; j--) if (hash(j, pet.seed) < pet.moveChance) return j
  return k - 12
}

const tileCenter = ([x, y]) => [x * TILE + TILE / 2, y * TILE + 13]

/** 지금 자리(px)에서 goals 중 가장 가까운 칸까지 가는 길 (화면 좌표 점들) */
export function petPath(px, py, goals) {
  const from = [Math.floor(px / TILE), Math.floor(py / TILE)]
  const path = isWalkable(from[0], from[1]) ? findPath(from[0], from[1], goals) : null
  return [[px, py], ...(path || []).map(tileCenter)]
}

/** 점들을 따라 dist(px)만큼 갔을 때의 위치 */
export function alongPath(pts, dist) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i]
    const [bx, by] = pts[i + 1]
    const len = Math.hypot(bx - ax, by - ay)
    if (dist <= len && len > 0) {
      const f = dist / len
      return { px: ax + (bx - ax) * f, py: ay + (by - ay) * f, dx: bx - ax, done: false }
    }
    dist -= len
  }
  const [px, py] = pts[pts.length - 1]
  return { px, py, dx: 0, done: true }
}

/** 지금 이 순간 동물의 위치와 모습 */
export function petState(pet, nowMs) {
  const k = Math.floor(nowMs / 1000 / pet.slot)
  const elapsed = nowMs / 1000 - k * pet.slot
  let plan = pet._plan
  if (!plan || plan.k !== k) {
    const fromSlot = lastMove(pet, k - 1)
    const toSlot = lastMove(pet, k)
    const from = spotFor(pet, fromSlot)
    const to = spotFor(pet, toSlot)
    const path = toSlot === k && (from[0] !== to[0] || from[1] !== to[1]) ? findPath(from[0], from[1], [to]) : null
    const pts = path ? [from, ...path] : [from]
    // 쉬는 모습: 오래 머물면 고양이는 잠들고, 강아지는 엎드림
    const restSlots = k - toSlot
    const rest = pet.kind === 'cat'
      ? restSlots >= 1 && hash(toSlot, pet.seed + 3) < 0.7 ? 'sleep' : 'sit'
      : restSlots >= 1 && hash(toSlot, pet.seed + 4) < 0.5 ? 'sleep' : 'sit'
    const face = hash(toSlot, pet.seed + 5) < 0.5 ? 'left' : 'right'
    plan = pet._plan = { k, pts, rest, face }
  }
  const { pts, rest } = plan
  const dist = Math.max(0, elapsed - 0.6) * pet.speed
  const seg = Math.min(pts.length - 1, Math.floor(dist))
  const walking = seg < pts.length - 1
  let dir = plan.face
  for (let i = Math.min(seg, pts.length - 2); i >= 0; i--) {
    const dx = pts[i + 1][0] - pts[i][0]
    if (dx) {
      dir = dx > 0 ? 'right' : 'left'
      break
    }
  }
  if (!walking && pts.length > 1) plan.face = dir
  let px
  let py
  if (walking) {
    const [ax, ay] = tileCenter(pts[seg])
    const [bx, by] = tileCenter(pts[seg + 1])
    const f = dist - seg
    px = ax + (bx - ax) * f
    py = ay + (by - ay) * f
  } else [px, py] = tileCenter(pts[pts.length - 1])

  let frame
  if (walking) frame = Math.floor(dist * 4) % 2 ? 'walkB' : 'walkA'
  else if (rest === 'sleep') frame = 'sleep'
  else if (pet.kind === 'dog') frame = Math.floor(nowMs / 160) % 2 ? 'sitA' : 'sitB' // 꼬리 흔들기
  else frame = 'sit'
  return { px, py, dir, frame, walking, sleeping: !walking && rest === 'sleep' }
}
