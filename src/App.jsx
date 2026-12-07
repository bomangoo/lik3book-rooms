import { useState } from 'react'
import EntryScreen from './components/EntryScreen.jsx'
import LibraryRoom from './components/LibraryRoom.jsx'
import { loadProfile, saveProfile } from './lib/storage.js'
import { isCharId } from './game/characters.js'

export default function App() {
  const [profile, setProfile] = useState(() => {
    const p = loadProfile()
    return p && isCharId(p.charId) ? p : null
  })
  // 서재가 가득 차 입구로 돌아왔을 때: 고른 캐릭터·이름을 그대로 두고 안내를 띄움
  const [fullFor, setFullFor] = useState(null)

  if (!profile) {
    return (
      <EntryScreen
        initial={fullFor}
        full={!!fullFor}
        onDismissFull={() => setFullFor(null)}
        onEnter={(p) => {
          setFullFor(null)
          saveProfile(p)
          setProfile(p)
        }}
      />
    )
  }
  return (
    <LibraryRoom
      profile={profile}
      onProfileChange={(p) => {
        saveProfile(p)
        setProfile(p)
      }}
      onFull={() => {
        // 저장된 캐릭터·이름은 그대로 두고 입구로 (다시 오면 이어서 들어가 봄)
        setFullFor(profile)
        setProfile(null)
      }}
    />
  )
}
