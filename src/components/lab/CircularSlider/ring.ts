/** The card facing the viewer when the ring is turned to angle (degrees); turning left (negative) brings the next card round. */
export function activeIndex(angle: number, n: number): number {
  return ((Math.round(-angle / (360 / n)) % n) + n) % n;
}
