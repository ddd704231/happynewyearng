import type { Sheep } from './sheep'

export type CardDesign = {
  templateId: number
  title: string
  message: string
  signature: string
  accent: string
  paper: string
  font: string
  align: 'left' | 'center'
  image?: string
  /** Set once the sender has moved or changed a lamb. */
  sheep?: Sheep[]
}

export type SavedCard = CardDesign & { id: string; savedAt: number }

export type Scene = 'dawn' | 'wine' | 'midnight' | 'cloud' | 'flower' | 'ribbon'

export type Template = {
  id: number
  name: string
  style: Scene
  accent: string
  paper: string
  title: string
  message: string
}

export const templates: Template[] = [
  { id: 3, name: '폴짝, 해를 넘는 양', style: 'cloud', accent: '#ffffff', paper: '#4a70d2', title: '양처럼 포근한 한 해', message: '좋은 일은 양껏 찾아오고\n밤에는 푹 잠들길 바라요.' },
  { id: 0, name: '아침 해와 양', style: 'dawn', accent: '#26337f', paper: '#f0bad8', title: '해가 떴어요, 양도요', message: '첫 해를 보다가 생각나서 써요.\n올해도 잘 부탁해요.' },
  { id: 1, name: '별똥별 타는 양', style: 'wine', accent: '#ffffff', paper: '#3b5cc0', title: '소원은 양껏 빌기', message: '별똥별이 세 개나 떨어져요.\n하나만 제 몫으로 남겨 주세요.' },
  { id: 5, name: '마주 보는 두 마리', style: 'ribbon', accent: '#26337f', paper: '#f0bad8', title: '올해도 옆자리는 너', message: '멀리 있어도 마음은\n코 닿을 거리야.' },
  { id: 2, name: '잠이 오는 밤', style: 'midnight', accent: '#ffffff', paper: '#3b5cc0', title: '양은 내가 셀게', message: '잠 안 오는 밤엔 전화해.\n너는 눈만 감고 있어.' },
  { id: 4, name: '꽃밭에 선 양', style: 'flower', accent: '#26337f', paper: '#b8b4f0', title: '꽃길은 양보할게', message: '예쁜 길은 네가 걸어.\n나는 옆에서 풀 뜯을게.' },
]

export const papers = [
  { name: '하늘', value: '#4a70d2' },
  { name: '밤하늘', value: '#3b5cc0' },
  { name: '연보라', value: '#b8b4f0' },
  { name: '분홍', value: '#f0bad8' },
]

export const inks = [
  { name: '흰색', value: '#ffffff' },
  { name: '연하늘', value: '#dfe7ff' },
  { name: '진분홍', value: '#a81d62' },
  { name: '남색', value: '#26337f' },
]

export const defaultDesign: CardDesign = {
  templateId: templates[0].id,
  title: templates[0].title,
  message: templates[0].message,
  signature: '당신의 친구가',
  accent: templates[0].accent,
  paper: templates[0].paper,
  font: 'poster',
  align: 'center',
}

/** A picture just as it was drawn, lambs, colours and type included. Only the words the sender wrote themselves come along. */
export function withTemplate(design: CardDesign, { id, paper, accent, title, message }: Template): CardDesign {
  return {
    ...defaultDesign,
    templateId: id,
    paper,
    accent,
    title: templates.some((entry) => entry.title === design.title) ? title : design.title,
    message: templates.some((entry) => entry.message === design.message) ? message : design.message,
    signature: design.signature,
  }
}

export type SampleCard = { name: string; likes: number; design: CardDesign }

const sample = (name: string, likes: number, templateId: number, title: string, message: string, font = 'poster'): SampleCard => {
  const { accent, paper } = templates.find((entry) => entry.id === templateId) ?? templates[0]
  return {
  name,
  likes,
  design: {
    ...defaultDesign,
    templateId,
    title,
    message,
    font,
    signature: `${name} 드림`,
    accent,
    paper,
  },
  }
}

export const sampleCards: SampleCard[] = [
  sample('서연', 128, 5, '올해도 나란히 걷자', '빨리 안 가도 괜찮아.\n네 옆이면 충분해.'),
  sample('민호', 96, 0, '떡국은 양껏 먹기', '나이는 한 살만 먹고\n떡국은 세 그릇 먹자.'),
  sample('지우', 74, 2, '푹 자는 한 해', '양을 백 마리 세도 잠이 안 오면\n나한테 전화해.'),
  sample('도윤', 62, 4, '꽃 피면 만나자', '봄이 오면 제일 먼저\n연락할게.'),
]
