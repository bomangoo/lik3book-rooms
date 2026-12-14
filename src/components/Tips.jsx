import { useEffect, useState } from 'react'
import PixelIcon from './PixelIcon.jsx'

// 서재에서 해 볼 수 있는 것들 (위에 잠깐 떴다가 사라지며 하나씩 알려 줌)
const TIPS = [
  { icon: 'chat', text: <>대화창에 <b>“감자야”</b>라고 불러 보세요. 강아지 감자가 달려와요</> },
  { icon: 'sparkle', text: <>트리를 눌러 <b>반짝반짝 불</b>을 밝혀 보세요</> },
  { icon: 'fire', text: <>벽난로를 눌러 <b>손을 녹여</b> 보세요</> },
  { icon: 'heart', text: <>고양이나 감자 곁에 가서 <b>쓰다듬어</b> 보세요</> },
  { icon: 'journal', text: <><b>방명록 책상</b>에 앉아 한마디 남겨 보세요</> },
  { icon: 'wave', text: <><b>“안녕”</b>이라고 말하면 손을 흔들어요</> },
  { icon: 'coffee', text: <>아래 버튼으로 <b>커피타임·낮잠시간</b> 같은 상태를 띄워 보세요</> },
  { icon: 'book', text: <><b>책장</b>을 눌러 책을 펼쳐 보세요</> },
]

const SHOW_MS = 6000
const GAP_MS = 14000
const FIRST_MS = 8000

/** 상단에 하나씩 떴다가 사라지는 놀이 안내 (hidden 동안은 쉼) */
export default function Tips({ hidden }) {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * TIPS.length))
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (hidden) {
      setVisible(false)
      return
    }
    let t = setTimeout(function show() {
      setVisible(true)
      t = setTimeout(() => {
        setVisible(false)
        setIndex((i) => (i + 1) % TIPS.length)
        t = setTimeout(show, GAP_MS)
      }, SHOW_MS)
    }, FIRST_MS)
    return () => clearTimeout(t)
  }, [hidden])

  if (!visible) return null
  const tip = TIPS[index]
  return (
    <div className="tip" role="status" onClick={() => setVisible(false)}>
      <PixelIcon name={tip.icon} size={20} />
      <span>{tip.text}</span>
    </div>
  )
}
