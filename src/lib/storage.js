// 캐릭터와 이름은 로컬 스토리지에 저장합니다.
// (탭이나 브라우저를 닫았다가 다시 와도 입장 화면 없이 바로 서재로 들어갑니다)
const KEY = 'lik3book.profile.v1'

function parse(raw) {
  if (!raw) return null
  const p = JSON.parse(raw)
  return typeof p?.name === 'string' && typeof p?.charId === 'string' ? p : null
}

export function loadProfile() {
  try {
    const p = parse(localStorage.getItem(KEY))
    if (p) return p
    // 예전(세션 스토리지)에 저장된 것도 읽어서 옮겨 둠
    const old = parse(sessionStorage.getItem(KEY))
    if (old) saveProfile(old)
    return old
  } catch {
    return null
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile))
  } catch {
    /* 무시 */
  }
}
