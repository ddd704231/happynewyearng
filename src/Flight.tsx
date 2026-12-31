import { useLayoutEffect, useRef } from 'react'
import type { CardDesign } from './cards'
import { Lamb } from './Lamb'
import { Postcard } from './Postcard'

export type Trip = { id: number; design: CardDesign; /** Where the card was lying. */ from: DOMRect }

/** Width of the card once it is on the lamb's back. */
const CARD = 74
const LOAD = 480
const CROUCH = 200
const LEAP = 900
const TOTAL = LOAD + CROUCH + LEAP

/** A lamb takes the finished card on its back and leaps into the collection with it, once. */
export function Flight({ trip, onDone }: { trip: Trip; onDone: () => void }) {
  const riderRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const lambRef = useRef<HTMLDivElement>(null)
  const signRef = useRef<HTMLSpanElement>(null)
  const sparksRef = useRef<HTMLDivElement>(null)
  const { from } = trip

  useLayoutEffect(() => {
    const rider = riderRef.current, card = cardRef.current, lamb = lambRef.current, sign = signRef.current, sparks = sparksRef.current
    if (!rider || !card || !lamb || !sign || !sparks) return
    const { innerWidth: width, innerHeight: height } = window

    // when the menu is scrolled away, a little sign comes down to be jumped into
    const menu = document.querySelector('[data-collection]')
    const menuSpot = menu?.getBoundingClientRect()
    const menuShows = !!menuSpot && menuSpot.top >= 0 && menuSpot.bottom <= height
    const door = menu && menuShows ? menu : sign
    const spot = door.getBoundingClientRect()
    // the sign is still waiting above the screen, so ask where it will hang
    const end = { x: spot.left + spot.width / 2, y: door === sign ? sign.offsetTop + spot.height / 2 : spot.top + spot.height / 2 }
    const start = {
      x: Math.min(Math.max(from.left + from.width / 2, 90), width - 90),
      y: Math.min(Math.max(from.top + from.height / 2 + 60, height * 0.45), height * 0.72),
    }
    const facing = end.x < start.x ? -1 : 1
    const all: Animation[] = []
    const play = (element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => all.push(element.animate(frames, { fill: 'both', ...options }))

    const lying = `translate(${from.left + from.width / 2 - start.x}px, ${from.top + from.height / 2 - start.y}px)`
    play(card, [
      { transform: `${lying} scale(1)` },
      { transform: `translate(${-8 * facing}px, -74px) scale(${CARD / from.width}) rotate(${-8 * facing}deg)` },
    ], { duration: LOAD, easing: 'cubic-bezier(.5, 0, .3, 1)' })

    play(lamb, [
      { transform: `scale(${0.2 * facing}, .2)`, opacity: 0, offset: 0 },
      { transform: `scale(${1.08 * facing}, 1.08)`, opacity: 1, offset: 0.4 },
      { transform: `scale(${facing}, 1)`, opacity: 1, offset: LOAD / (LOAD + CROUCH) },
      { transform: `translateY(9px) scale(${1.1 * facing}, .82)`, opacity: 1, offset: 0.9 },
      { transform: `scale(${facing}, 1)`, opacity: 1, offset: 1 },
    ], { duration: LOAD + CROUCH })

    // up steeply, then over and in
    const top = { x: start.x + (end.x - start.x) * 0.3, y: Math.min(end.y + 70, start.y - 120) }
    const steps = 30
    play(rider, Array.from({ length: steps + 1 }, (_, step) => {
      const t = step / steps, back = 1 - t
      const x = back * back * start.x + 2 * back * t * top.x + t * t * end.x
      const y = back * back * start.y + 2 * back * t * top.y + t * t * end.y
      const size = 1 - 0.8 * t ** 1.7
      return { transform: `translate(${x}px, ${y}px) rotate(${facing * (-16 + 34 * t)}deg) scale(${size})`, opacity: t > 0.94 ? (1 - t) / 0.06 : 1 }
    }), { duration: LEAP, delay: LOAD + CROUCH, easing: 'cubic-bezier(.3, .3, .6, .9)' })
    // before the leap it stands level
    play(rider, [
      { transform: `translate(${start.x}px, ${start.y}px) rotate(0)` },
      { transform: `translate(${start.x}px, ${start.y}px) rotate(${-16 * facing}deg)` },
    ], { duration: CROUCH, delay: LOAD, fill: 'backwards' })

    if (door === sign) play(sign, [
      { transform: 'translateY(-90px)', offset: 0 }, { transform: 'none', offset: 0.18 },
      { transform: 'none', offset: 0.84 }, { transform: 'translateY(-90px)', offset: 1 },
    ], { duration: TOTAL + 900, easing: 'ease-in-out' })
    door.animate([{ scale: '1' }, { scale: '1.22' }, { scale: '.94' }, { scale: '1' }], { duration: 460, delay: TOTAL - 60, easing: 'ease-out' })

    sparks.style.translate = `${end.x}px ${end.y}px`
    ;[...sparks.children].forEach((spark, at) => {
      const angle = (at / sparks.children.length) * Math.PI * 2 + 0.4, reach = at % 2 ? 40 : 60
      play(spark, [
        { transform: 'scale(.2)', opacity: 0 },
        { transform: `translate(${Math.cos(angle) * reach * 0.7}px, ${Math.sin(angle) * reach * 0.5}px) scale(1)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach * 0.7}px) scale(.3)`, opacity: 0 },
      ], { duration: 700, delay: TOTAL - 80, easing: 'ease-out' })
    })

    const timeout = window.setTimeout(onDone, TOTAL + 920)
    return () => {
      window.clearTimeout(timeout)
      all.forEach((animation) => animation.cancel())
    }
  }, [from, onDone])

  return (
    <div className="flight" aria-hidden="true" inert>
      <span className="flight-sign" ref={signRef}>카드 모음</span>
      <div className="flight-rider" ref={riderRef}>
        <div className="flight-card" ref={cardRef} style={{ width: from.width, left: -from.width / 2, top: -from.height / 2 }}><Postcard design={trip.design} /></div>
        <div className="flight-lamb" ref={lambRef}><Lamb pose="leap" tone="pink" /></div>
      </div>
      <div className="flight-sparks" ref={sparksRef}>{Array.from({ length: 8 }, (_, at) => <svg key={at} viewBox="-10 -10 20 20"><path d="M0-10Q1.6-1.6 10 0 1.6 1.6 0 10-1.6 1.6-10 0-1.6-1.6 0-10Z" /></svg>)}</div>
    </div>
  )
}
