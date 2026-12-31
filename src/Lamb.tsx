import leap from './art/lamb-leap.webp'
import leapBlue from './art/lamb-leap-blue.webp'
import leapPink from './art/lamb-leap-pink.webp'
import look from './art/lamb-look.webp'
import lookBlue from './art/lamb-look-blue.webp'
import lookPink from './art/lamb-look-pink.webp'
import side from './art/lamb-side.webp'
import sideBlue from './art/lamb-side-blue.webp'
import sidePink from './art/lamb-side-pink.webp'
import stand from './art/lamb-stand.webp'
import standBlue from './art/lamb-stand-blue.webp'
import standPink from './art/lamb-stand-pink.webp'
import type { Pose } from './lambShapes'
import type { Tone } from './sheep'

const pictures: Record<Tone, Record<Pose, string>> = {
  white: { leap, look, side, stand },
  pink: { leap: leapPink, look: lookPink, side: sidePink, stand: standPink },
  blue: { leap: leapBlue, look: lookBlue, side: sideBlue, stand: standBlue },
}

export function Lamb({ pose, tone = 'white' }: { pose: Pose; tone?: Tone }) {
  return <img className="lamb-picture" src={pictures[tone][pose]} alt="" draggable={false} />
}
