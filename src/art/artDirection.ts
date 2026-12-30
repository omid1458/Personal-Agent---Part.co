// Project ink behind the whole character. The back of an expanded head
// would otherwise draw a dark crescent through the recessed ear lining.
export const inkProjection = `
  varying vec2 printPlane;
  vec4 projectLayer(vec3 point, float border) {
    vec4 view = modelViewMatrix * vec4(point,1.);
    printPlane = view.xy - modelViewMatrix[3].xy;
    if (border>0.) view.z -= 2.4;
    return projectionMatrix*view;
  }
`

// Skin, ear bowls and clothes share the same light, print screen and cel
// thresholds. The cloth shader keeps its own weave and stitch relief.
export const illustration = `
  varying vec2 printPlane;
  const vec3 strokeInk=vec3(.023,.013,.043);
  vec3 illustrate(float finish,vec3 pigment,vec3 n,vec2 uv) {
    vec3 result;

    float key=dot(n,normalize(vec3(-.57,.79,.64)));
    float edge=pow(1.-abs(n.z),2.3);
    float light=smoothstep(-.86,.94,key);

    float gloss=max(dot(n,normalize(vec3(-.32,.52,.76))),0.);
    if(finish<1.5){
      // Two cel-shaded layers, a reflected rim and a print halftone.
      float tones=.51+.48*smoothstep(-.13,-.09,key)+.24*smoothstep(.71,.74,key);
      result=pigment*tones;
      vec2 halftone=mat2(.866,-.5,.5,.866)*printPlane*18.;
      float dotSize=clamp(.24-key*.37,.0,.43);
      float aa=clamp(fwidth(halftone.x)*.42,.035,.16);
      float dotInk=1.-smoothstep(dotSize-aa,dotSize+aa,length(fract(halftone)-.5));
      result*=1.-.48*dotInk*smoothstep(0.,.1,dotSize);
      result+=.14*smoothstep(.65,.92,edge);
      result=mix(result,vec3(1.,.975,.87),.86*smoothstep(.986,.992,gloss));
    }else if(finish<2.5){
      result=pigment*(.57+.47*light+.20*smoothstep(.53,.58,key));
      result+=vec3(.29,.215,.38)*edge+.17*pow(gloss,17.);
      result=mix(result,vec3(1.,.97,1.),.9*smoothstep(.989,.992,gloss));
    }else if(finish<3.5){
      // Brushed velvet, warm reflected light and a subtle diagonal weave.
      float weave=.028*sin(dot(uv,vec2(218.,86.)))*sin(dot(uv,vec2(-89.,223.)));
      result=mix(pigment,vec3(.09,.043,.053),.20)*(.33+.81*light+weave);
      result+=vec3(.26,.205,.135)*edge;
    }else{
      // A faint stippled matte finish for the sculpted clay.
      float grain=fract(sin(dot(floor(uv*244.),vec2(31.7,47.41)))*3489.72);
      result=mix(pigment,vec3(1.,.925,.84),.21)*(.53+.63*light+.032*grain);
      result+=.14*pow(gloss,8.)+.16*edge;
    }
    return result;
  }
`
