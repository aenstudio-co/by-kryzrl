'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { SLIDES } from '@/lib/slides'
import { Sheet, Section, Text, SheetList } from '../Sheet'
import styles from './HomeCarousel.module.css'

const SHIFT = 26 // px the card + sheet slide while changing slides

export default function HomeCarousel() {
  const [slide, setSlide] = useState(0)
  const cardRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const incoming = useRef(0)
  const swipeX = useRef<number | null>(null)

  const animated = () => [cardRef.current, sheetRef.current].filter((el): el is HTMLDivElement => !!el)

  const goTo = (target: number, dir?: number) => {
    const i = (target + SLIDES.length) % SLIDES.length
    if (i === slide || busy.current) return
    busy.current = true
    const d = dir ?? (i > slide ? 1 : -1)
    incoming.current = d
    Promise.all(
      animated().map(
        (el) =>
          el.animate(
            [
              { opacity: 1, transform: 'translateX(0)' },
              { opacity: 0, transform: `translateX(${-d * SHIFT}px)` },
            ],
            { duration: 140, easing: 'ease-in', fill: 'forwards' },
          ).finished,
      ),
    )
      .then(() => setSlide(i))
      .catch(() => {
        busy.current = false
      })
  }

  // after React has swapped the content, slide the new slide in
  useEffect(() => {
    const d = incoming.current
    if (!d) return
    incoming.current = 0
    const els = animated()
    els.forEach((el) => el.getAnimations().forEach((a) => a.cancel()))
    Promise.all(
      els.map(
        (el) =>
          el.animate(
            [
              { opacity: 0, transform: `translateX(${d * SHIFT}px)` },
              { opacity: 1, transform: 'translateX(0)' },
            ],
            { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          ).finished,
      ),
    )
      .catch(() => {})
      .finally(() => {
        busy.current = false
      })
  }, [slide])

  const onDown = (e: PointerEvent) => {
    swipeX.current = e.clientX
  }
  const onUp = (e: PointerEvent) => {
    if (swipeX.current === null) return
    const dx = e.clientX - swipeX.current
    swipeX.current = null
    if (Math.abs(dx) > 40) goTo(slide + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1)
  }

  const s = SLIDES[slide]

  return (
    <>
      <div
        ref={cardRef}
        className={styles.card}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (swipeX.current = null)}
      >
        {s.media && /\.(mp4|webm|mov)$/i.test(s.media) ? (
          <video key ={s.media} className={styles.media} src={s.media} autoPlay muted loop playsInline />
        ) : (
          <div
            className={styles.media}
            style={s.media ? {backgroundImage: `url("${s.media}")`} : { backgroundColor: s.placeholder }}
          />
         ) }

      </div>

      <button className={styles.prev} aria-label="Previous slide" onClick={() => goTo(slide - 1, -1)}>
        <svg viewBox="0 0 13 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="11 2 2 11 11 20" />
        </svg>
      </button>

      <button className={styles.next} aria-label="Next slide" onClick={() => goTo(slide + 1, 1)}>
        <svg viewBox="0 0 13 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="2 2 11 11 2 20" />
        </svg>
      </button>

      <div className={styles.dots}>
        {SLIDES.map((sl, i) => (
          <button
            key={sl.title}
            className={`${styles.dot} ${i === slide ? styles.on : ''}`}
            aria-label={`Slide ${i + 1}`}
            onClick={() => goTo(i)}
          />
        ))}
      </div>

      <Sheet innerRef={sheetRef}>
          <Section title={s.title} first>
            <SheetList {...s.list} />
          </Section>
          <Section title="Pricing">
            <Text>{s.pricing}</Text>
          </Section>
          <Section title="Toolkit">
            <Text>{s.toolkit}</Text>
            {s.tools && <SheetList {...s.tools} tools />}
          </Section>
          <Section title="Timeline">
            <Text>{s.timeline}</Text>
          </Section>
      </Sheet>
    </>
  )
}