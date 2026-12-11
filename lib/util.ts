export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const rand = (a: number, b: number) => a + Math.random() * (b - a)
export const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]

/** Random muted color, used for placeholder cards until real images exist. */
export const randomMuted = () =>
  `hsl(${Math.floor(rand(0, 360))}, ${Math.floor(rand(14, 32))}%, ${Math.floor(rand(78, 89))}%)`

export function shuffleInPlace<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
