export const waveGLSL = `
vec4 blueWave(vec2 uv, float t, float intensity) {
  float energy = clamp(intensity, 0.0, 1.0);
  float x = (uv.x - 0.5) * 5.8;

  // A broad S-shaped swell carries smaller travelling ripples.
  float phase = x + (0.34 + 0.14 * energy) * sin(t)
                  + 0.18 * sin(x + t);
  float drift = 2.0 * phase + t;
  float crest = 0.50 + (0.098 + 0.024 * energy) * sin(phase)
                     + 0.015 * sin(drift)
                     + 0.006 * cos(3.0 * phase - 2.0 * t);
  float d = uv.y - crest;

  float pearl = 0.5 + 0.5 * cos(drift - 5.0 * d);
  float violet = smoothstep(-0.48, 1.0, sin(0.93 * x - t + 5.0 * d));
  vec3 mist = mix(vec3(0.65, 0.94, 1.0), vec3(0.89, 0.88, 1.0), violet);
  vec3 cyan = vec3(0.025, 0.81, 1.0);
  vec3 lavender = vec3(0.65, 0.58, 1.0);
  vec3 glass = mix(cyan, lavender, 0.94 * violet);

  // Slow subsurface currents keep the saturated blue foundation fluid.
  float current = sin(x + t + 3.0 * d) * cos(0.65 * x - t - 5.0 * d);
  vec3 deepBlue = vec3(19.0, 96.0, 255.0) / 255.0;
  deepBlue += vec3(0.023, 0.068, 0.0) * current;
  vec3 color = mix(mist, glass, smoothstep(-0.17, 0.015, d));
  float depth = smoothstep(crest - 0.045, 0.71 + 0.16 * (crest - 0.5), uv.y);
  color = mix(color, deepBlue, depth);

  // A translucent refracted fold opens and closes beneath the crest.
  float fold = (d - 0.026 - 0.087 * pearl) / (0.019 + 0.055 * pearl);
  vec3 refraction = mix(vec3(0.46, 0.39, 1.0), vec3(0.08, 0.94, 1.0), violet);
  color = mix(color, refraction, (0.32 + 0.15 * energy) * exp(-fold * fold));

  // Fine capillary motion breaks up the luminous edge within its soft bloom.
  float foam = sin(19.0 * x + 3.0 * t + 1.8 * sin(6.0 * x - t))
             * sin(31.0 * x - 2.0 * t + 58.0 * d);
  float edge = (d + 0.0018 * foam) / (0.0046 + 0.002 * energy + 0.0016 * foam);
  float bloom = d / (0.024 + 0.023 * pearl);
  color = mix(color, vec3(0.86, 0.99, 1.0), (0.36 + 0.16 * pearl) * exp(-bloom * bloom));
  color = mix(color, vec3(1.0), (0.91 + 0.09 * pearl) * exp(-edge * edge));

  float alpha = smoothstep(0.16, 0.35, uv.y)
              * mix(0.16 + 0.07 * pearl, 1.0, smoothstep(-0.18, -0.006, d));
  return vec4(color, alpha);
}
`
