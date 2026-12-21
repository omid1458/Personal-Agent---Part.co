export const windGLSL = `
vec3 comb(vec3 normal, vec3 strand, float tip, float phase, vec4 hand, float sway) {
  float length2 = dot(strand, strand);
  if (tip <= 0.0 || length2 < 1e-10) return strand;

  // Follow the coat's natural grain. Integer harmonics close the eight-second loop.
  float grain = dot(normal.xy, vec2(3.4, 5.3));
  float curl = sin(phase + dot(normal, vec3(-8.2, 6.4, 3.1)));
  float flutter = sin(5.0 * phase - grain + dot(strand, vec3(37.0, -43.0, 29.0)));
  float angle = 2.0 * phase + grain + 1.15 * curl + 0.21 * flutter;
  vec2 sweep = vec2(0.086 * cos(angle), 0.072 * sin(angle));
  sweep += vec2(-normal.y, normal.x) * (0.036 * curl + 0.012 * flutter);
  sweep.x -= 0.068 * sway;

  // Part the nap around the fingertip and carry it along the stroke.
  vec2 delta = normal.xy - hand.xy;
  float contact = 1.0 - smoothstep(0.0, 0.46 * 0.46, dot(delta, delta));
  contact *= hand.w * smoothstep(0.0, 0.35, normal.z);
  vec2 stroke = vec2(0.112 * clamp(hand.z, -1.0, 1.0), -0.052) + 0.18 * delta;
  sweep = mix(sweep, stroke, 0.92 * contact);

  // Keep the short hairs framing both eyes quiet, including during brushing.
  vec2 eye = vec2(abs(normal.x) - 0.304, normal.y - 0.07);
  float clearance = smoothstep(0.16 * 0.16, 0.35 * 0.35, dot(eye, eye));
  float flex = tip * tip * mix(0.08, 1.0, clearance);

  // Project onto the strand's tangent plane, then rotate by the requested chord.
  vec3 bend = vec3(sweep, 0.0);
  bend -= strand * (dot(bend, strand) / length2);
  float bend2 = dot(bend, bend);
  float limit2 = min(0.115 * 0.115, 0.81 * length2);
  float scale2 = flex * flex * min(1.0, limit2 / max(bend2, 1e-12));
  float cosine = 1.0 - 0.5 * bend2 * scale2 / length2;
  return strand * cosine + bend * sqrt(0.5 * (1.0 + cosine) * scale2);
}
`
