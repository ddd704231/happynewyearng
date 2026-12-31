import type { Template } from './cards'
import { Lamb } from './Lamb'
import { LambButton } from './LambButton'
import { Lambs } from './Lambs'
import { Lettering } from './Lettering'
import { Parade } from './Parade'
import { Snow } from './Snow'
import star from './art/star.webp'

type HomeProps = {
  onMake: () => void
  onRoll: () => void
  onPickScene: (template: Template) => void
}

export function Home({ onMake, onRoll, onPickScene }: HomeProps) {
  return (
    <main>
      <section className="hero">
        <Snow />
        <img className="star" src={star} alt="" />
        <Lettering />
        <Lambs />
        <div className="hero-foot">
          <p>2027년, 포근한 양의 해가 밝았어요.<br />보고 싶은 사람에게 연하장을 보내세요.</p>
          <LambButton onClick={onMake} />
        </div>
      </section>

      <section className="section">
        <h2 className="display">마음에 드는 양을<br />골라 보세요</h2>
        <Parade onPickScene={onPickScene} />
      </section>

      <section className="counting">
        <Snow />
        <p className="display">양 한 마리, 양 두 마리,<br />연하장 한 장.</p>
        <button className="text-button" onClick={onRoll}>양이랑 눈 굴리러 가기</button>
        <div className="counting-lambs" aria-hidden="true"><Lamb pose="side" /><Lamb pose="leap" /></div>
      </section>

      <section className="section">
        <h2 className="display">먼저 도착한<br />새해 인사</h2>
        <p className="wish-empty">아직 도착한 인사가 없어요.</p>
      </section>
    </main>
  )
}
