import type { CardDesign } from './cards'

const agent = navigator.userAgent
/** iPads call themselves Macs, but a Mac has no touch screen. */
export const onApple = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)
/** KakaoTalk opens links in a browser of its own, which cannot download files. */
export const inKakao = /KAKAOTALK/i.test(agent)
/** Phones and tablets get the finished picture on screen; a plain download is often dropped there. */
export const byTouch = onApple || inKakao || /Android/.test(agent) || window.matchMedia('(pointer: coarse)').matches

export const fileName = '2027-연하장.png'

const readFile = (file: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(file)
})

/** Whether a `unicode-range` holds any of these characters. No range means all of them. */
function covers(range: string, points: number[]) {
  if (!range) return true
  return range.split(',').some((part) => {
    const [first, last = first] = part.trim().replace(/^u\+/i, '').split('-')
    const from = parseInt(first.replaceAll('?', '0'), 16), to = parseInt(last.replaceAll('?', 'f'), 16)
    return points.some((point) => point >= from && point <= to)
  })
}

/** Korean type comes in about a hundred files per weight. Only the few that hold the card's own words are needed. */
async function cardFonts(card: HTMLElement) {
  const families = getComputedStyle(card).fontFamily.split(',').map((name) => name.trim().replace(/["']/g, ''))
  const points = [...new Set(card.textContent ?? '')].map((letter) => letter.codePointAt(0) ?? 0)
  const faces: string[] = []
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList
    try { rules = sheet.cssRules } catch { continue }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue
      if (!families.includes(rule.style.getPropertyValue('font-family').replace(/["']/g, ''))) continue
      if (covers(rule.style.getPropertyValue('unicode-range'), points)) faces.push(rule.cssText)
    }
  }
  const packed = await Promise.all(faces.map(async (face) => {
    const url = /url\(["']?(https?:[^"')]+)["']?\)/.exec(face)?.[1]
    if (!url) return face
    try {
      const answer = await fetch(url)
      return answer.ok ? face.replace(url, await readFile(await answer.blob())) : ''
    } catch {
      return '' // the card still gets made, in the next typeface of the list
    }
  }))
  return packed.join('\n')
}

export async function drawCard(card: HTMLElement) {
  // hold the lambs still, right where they were put
  card.classList.add('postcard-still')
  try {
    const [{ toPng }, fontEmbedCSS] = await Promise.all([import('html-to-image'), cardFonts(card)])
    return await toPng(card, {
      pixelRatio: 3,
      fontEmbedCSS,
      filter: (node) => !(node instanceof Element && (node.classList.contains('lamb-grip') || node.classList.contains('card-writer'))),
    })
  } finally {
    card.classList.remove('postcard-still')
  }
}

export function toFile(picture: string) {
  const bytes = Uint8Array.from(window.atob(picture.split(',')[1]), (letter) => letter.charCodeAt(0))
  return new File([bytes], fileName, { type: 'image/png' })
}

/** Photos are far too large for a URL, so the link carries everything else. */
export function cardLink({ templateId, title, message, signature, accent, paper, font, align, sheep, sky }: CardDesign) {
  const payload = JSON.stringify({ templateId, title, message, signature, accent, paper, font, align, sheep, sky })
  const encoded = encodeURIComponent(window.btoa(unescape(encodeURIComponent(payload))))
  return `${window.location.origin}${window.location.pathname}?card=${encoded}`
}

const LONGEST_SIDE = 1400

/** A phone's photo is several megabytes: too much to keep on the device or to draw. The card needs far less. */
export async function readPhoto(file: File) {
  const original = await readFile(file)
  const photo = new Image()
  photo.src = original
  await photo.decode()
  const scale = Math.min(1, LONGEST_SIDE / Math.max(photo.naturalWidth, photo.naturalHeight))
  if (scale === 1 && file.size < 600_000) return original
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(photo.naturalWidth * scale)
  canvas.height = Math.round(photo.naturalHeight * scale)
  const pen = canvas.getContext('2d')
  if (!pen) return original
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.drawImage(photo, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.84)
}
