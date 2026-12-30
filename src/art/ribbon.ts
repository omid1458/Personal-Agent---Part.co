// Three translucent folds. Each layer has a soft body, a narrow rim and a
// travelling specular band. All harmonics close with the portrait loop.
export const ribbon=`
  float gauss(float d, float k) { return exp(-d * d * k); }
  void main(){
    float x=screen.x;
    float y=screen.y;
    float a=sin(t-.85+x*3.1);
    float b=cos(t*2.+5.2*x);
    float curve=.46+.142*sin(x*5.1-1.42+.45*a)+.038*a;
    float top=curve-.069+.08*cos(x*3.2+t)+.012*b;
    float mid=.54+.127*sin(x*4.74-.47+.55*a)-.069*a;
    float base=.61+.116*sin(x*5.3+.32+.42*b)+.026*a;
    float light=.52+.45*sin(t+4.4*x);

    float silk=gauss(y-curve,16.);
    float fold=gauss(y-top,85.)*smoothstep(-.012,.025,y-top);
    float front=gauss(y-mid,89.)*smoothstep(-.015,.027,y-mid);
    float underside=gauss(y-base,128.);
    float spec=gauss(y-top,17040.)*(.56+.4*light)
              +gauss(y-mid,26214.)*(.8-.48*light)
              +gauss(y-base,6035.)*.46;
    float sheen=gauss(y-mid+.025,520.)*(.44+.42*light)
               +gauss(y-top+.034,365.)*.56;
    vec3 pearl=vec3(1.,.959,.86);
    vec3 peach=vec3(1.,.665,.398);
    vec3 berry=vec3(.959,.291,.44);
    vec3 col=mix(vec3(1.,.745,.714),peach,.32+.43*light);
    col=mix(col,berry,.36*fold+.57*front+.29*underside);
    col=mix(col,pearl,min(1.,sheen+spec));
    col+=.018*grain();
    float alpha=.59*silk+.265*front+.21*fold+.14*underside+.47*spec;
    alpha*=smoothstep(.0,.24,y)*(1.-smoothstep(.78,.995,y));
    gl_FragColor=vec4(col,min(.995,alpha));
  }
`
