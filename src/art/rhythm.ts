export function rhythm(index:number,count:number):{height:number;delay:number;opacity:number} {
  const position = count > 1
    ? Math.max(0, Math.min(1, index / (count - 1)))
    : 0.5
  const phase = (position - 0.5) * 2 * Math.PI
  const taper = 4 * position * (1 - position)

  function peak(center: number, width: number): number {
    const distance = (position - center) / width
    return Math.exp(-distance * distance)
  }

  const envelope = 0.045
    + 0.22 * peak(0.138, 0.041)
    + 0.56 * peak(0.283, 0.068)
    + 0.19 * peak(0.388, 0.032)
    + 0.955 * peak(0.5, 0.064)
    + 0.48 * peak(0.638, 0.047)
    + 0.57 * peak(0.747, 0.055)
    + 0.23 * peak(0.864, 0.036)

  // Two drifting harmonics give neighboring bars a shared, uneven rhythm.
  const texture = 0.72
    + 0.17 * Math.cos(9 * phase + 0.65 * Math.sin(5 * phase))
    + 0.11 * Math.cos(24 * phase + phase * phase)

  const strength = Math.min(1, taper * envelope * texture)
  const cycle = 0.04 + 0.92 * position + 0.025 * Math.sin(3 * phase)

  return {
    height: 2 + 98 * strength,
    delay: -2 * cycle,
    opacity: 0.4 + 0.6 * Math.sqrt(strength),
  }
}
