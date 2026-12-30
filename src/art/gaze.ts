export function gaze(
  u: number,
  v: number,
  caretX: number,
  caretY: number,
  aspect: number,
  roll: number
): { pupilX: number; pupilY: number; yaw: number; pitch: number } {
  // Express both axes in units of the longer viewport edge, with Y pointing up.
  const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : 1
  const span = Math.max(1, ratio)
  const dx = (caretX - u) * (ratio / span)
  const dy = (v - caretY) / span

  if (dx === 0 && dy === 0) {
    return { pupilX: 0, pupilY: 0, yaw: 0, pitch: 0 }
  }

  // Undo the character's Z rotation to obtain eye-local displacement.
  const cos = Math.cos(roll)
  const sin = Math.sin(roll)
  const localX = dx * cos + dy * sin
  const localY = dy * cos - dx * sin

  // Smooth elliptical saturation retains sensitivity to distant caret movement.
  const eyeGain = 0.2
  const offsetX = localX * eyeGain
  const offsetY = localY * eyeGain
  const eyeScale = 1 / Math.hypot(1, offsetX / 0.060, offsetY / 0.075)

  // Three.js XYZ rotation turns the forward-facing +Z axis in camera space.
  const headScale = 0.35 / Math.hypot(0.4, dx, dy)

  return {
    pupilX: offsetX * eyeScale,
    pupilY: offsetY * eyeScale,
    yaw: dx * headScale,
    pitch: -dy * headScale,
  }
}
