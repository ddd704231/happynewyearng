import { useEffect, useRef, useState } from 'react'
import { Snow } from './Snow'
import { startRolling } from './rolling'
import type { Rolling } from './rolling'

export type Wish = { title: string; message: string }

const wishes: Wish[] = [
  { title: '천천히 굴러도 괜찮아', message: '언제나 좋은 일만\n가득할거양.' },
  { title: '복이 데굴데굴', message: '굴러오는 복은 전부\n네 거양.' },
  { title: '올해는 다 잘될거양', message: '하는 일마다 술술\n기분 좋게 풀릴거양.' },
  { title: '행복이 눈덩이처럼', message: '매일매일 커져서\n양팔 가득 안게 될거양.' },
  { title: '통장에도 소복소복', message: '자고 일어나면\n기쁜 일이 쌓여 있을거양.' },
  { title: '웃을 일만 한가득', message: '올해 제일 많이 웃는 사람은\n바로 너일거양.' },
  { title: '좋은 사람만 곁에', message: '따뜻한 마음이\n일 년 내내 함께할거양.' },
  { title: '소원은 다 이루어질거양', message: '마음에 품은 일 전부\n반짝반짝 빛날거양.' },
]

const sizes = ['귤만 해요.', '사과만 해요.', '배만 해요.', '수박만 해요.', '양 엉덩이만 해요.', '거의 양만 해요!']

/** Roll a snowball with the lamb; the wish inside can go straight onto a card. */
export function SnowField({ onWrite }: { onWrite: (wish: Wish) => void }) {
  const fieldRef = useRef<HTMLCanvasElement>(null)
  const rollingRef = useRef<Rolling>(null)
  const [size, setSize] = useState(-1)
  const [turn, setTurn] = useState(() => Math.floor(Math.random() * wishes.length))
  const [open, setOpen] = useState(false)
  const wish = wishes[turn % wishes.length]

  useEffect(() => {
    const rolling = startRolling(
      fieldRef.current!,
      (part) => setSize(part === 0 ? -1 : Math.min(sizes.length - 1, Math.floor(part * sizes.length))),
      () => setOpen(true),
    )
    rollingRef.current = rolling
    return rolling.stop
  }, [])

  const again = () => {
    setOpen(false)
    setTurn((current) => current + 1)
    rollingRef.current?.again()
  }

  return (
    <main className="snowball">
      <Snow />
      <canvas ref={fieldRef} role="img" aria-label="양이 눈덩이를 굴리는 눈밭. 화살표 키로도 움직일 수 있어요." />
      <div className="snowball-words" key={open ? turn : 'rolling'}>
        <h1 className="display">{open ? wish.title : '눈 굴리기'}</h1>
        {open ? <p className="snowball-wish">{wish.message}</p> : <p>눈밭에서 양을 이끌어 눈덩이를 굴려 보세요.<br />양만 해지면 덕담이 나와요.</p>}
        {open
          ? <div className="snowball-actions"><button className="button button-quiet" onClick={() => onWrite(wish)}>이 말로 연하장 쓰기</button><button className="text-button" onClick={again}>한 번 더 굴리기</button></div>
          : <p className="snowball-size">{size >= 0 && `지금은 ${sizes[size]}`}</p>}
      </div>
      <p className="unseen" role="status">{open ? `눈덩이에서 덕담이 나왔어요. ${wish.title}` : ''}</p>
    </main>
  )
}
