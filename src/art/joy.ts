function arc(time:number, start:number, end:number):number {
  if (time <= start || time >= end) return 0
  const progress = (time - start) / (end - start)
  return 4 * progress * (1 - progress)
}

export function joy(age:number,index:number):{hop:number;roll:number;squash:number;grin:number} {
  const time = age - index * .052
  const firstLift = .16
  const firstLanding = .60
  const secondLift = .70
  const secondLanding = 1
  const rest = 1.18

  if (age < 0 || time <= 0) return {hop:0, roll:0, squash:0, grin:0}
  if (time >= rest) return {hop:0, roll:0, squash:0, grin:1}

  // Close the eyes into happy crescents before leaving the ground.
  const smile = Math.min(1, time / .11)
  const grin = smile * smile * (3 - 2 * smile)

  // The shorter second flight follows the same approximate gravity.
  const first = arc(time, firstLift, firstLanding)
  const second = arc(time, secondLift, secondLanding)
  const hop = .116 * first + .054 * second

  // Squared arcs ease the body into each compression and release.
  const anticipation = arc(time, 0, firstLift) ** 2
  const rebound = arc(time, firstLanding, secondLift) ** 2
  const settle = arc(time, secondLanding, rest) ** 2
  const firstStretch = arc(time, firstLift, firstLift + .21) ** 2
  const secondStretch = arc(time, secondLift, secondLift + .15) ** 2
  const squash = -.108 * anticipation + .086 * firstStretch
    - .12 * rebound + .058 * secondStretch - .062 * settle

  const direction = index % 2 === 0 ? 1 : -1
  const roll = direction * (
    -.052 * anticipation + .215 * first ** 2
    - .132 * second ** 2 + .032 * settle
  )

  return {hop, roll, squash, grin}
}
