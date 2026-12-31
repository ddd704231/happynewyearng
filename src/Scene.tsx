import cloud from './art/scene-cloud.webp'
import dawn from './art/scene-dawn.webp'
import flower from './art/scene-flower.webp'
import midnight from './art/scene-midnight.webp'
import ribbon from './art/scene-ribbon.webp'
import wine from './art/scene-wine.webp'
import comets from './art/sky-comets.webp'
import hearts from './art/sky-hearts.webp'
import moon from './art/sky-moon.webp'
import type { Scene as SceneName, Sky } from './cards'

const pictures: Record<SceneName, string> = { cloud, dawn, flower, midnight, ribbon, wine }

/** The land without its lambs. It is see-through, so the colour of the paper becomes the sky. */
export function Scene({ name }: { name: SceneName }) {
  return <img className="scene-land" src={pictures[name]} alt="" />
}

const charms: Record<Sky, string> = { comets, hearts, moon }

/** A moon, shooting stars or hearts, laid over the land. */
export function SkyCharm({ name }: { name: Sky }) {
  return <img className="scene-sky" src={charms[name]} alt="" />
}
