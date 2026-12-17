import { Geo } from './geo';
import { M4, V3, ident, lookAt, mul, norm, ortho, perspective, scale } from './math';

export interface Mat {
  color: string; map?: WebGLTexture; rough?: number; spec?: number; coat?: number;
  wrap?: number; alpha?: number; cut?: boolean; catcher?: number; bump?: number; env?: number;
}
export class Mesh {
  matrix: M4 = ident(); visible = true; shadow = true; count = -1;
  vao: WebGLVertexArrayObject; buf: WebGLBuffer[] = []; total = 0;
  constructor(private gl: WebGL2RenderingContext, geo: Geo, public mat: Mat) {
    this.vao = gl.createVertexArray()!;
    for (let i = 0; i < 4; i++) this.buf.push(gl.createBuffer()!);
    this.set(geo);
  }
  set(geo: Geo) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    ([[geo.pos, 3], [geo.nrm, 3], [geo.uv, 2]] as [number[], number][]).forEach(([data, size], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[i]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buf[3]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(geo.idx), gl.DYNAMIC_DRAW);
    this.total = geo.idx.length;
    gl.bindVertexArray(null);
  }
}

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t;
uniform mat4 M, VP, L;
out vec3 vP, vN; out vec2 vT; out vec4 vL;
void main(){ vec4 w = M*vec4(p,1.); vP=w.xyz; vN=transpose(inverse(mat3(M)))*n; vT=t; vL=L*w; gl_Position=VP*w; }`;

const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN; in vec2 vT; in vec4 vL; out vec4 O;
uniform vec3 eye, sun, color; uniform sampler2D map; uniform sampler2DShadow sm;
uniform float useMap, rough, spec, coat, wrap, alpha, cut, catcher, bump, envK;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float hash(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
float noise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float a=mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x), f.y);
  float b=mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x), f.y);
  return mix(a,b,f.z); }
float shadow(){
  vec3 c = vL.xyz/vL.w*.5+.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.) return 1.;
  float s=0.; for(int i=0;i<16;i++){ float a=float(i)*2.39996, r=sqrt(float(i)+.5)/4.;
    s+=texture(sm, vec3(c.xy+vec2(cos(a),sin(a))*r*(catcher>0.?.022:.006), c.z-.004)); }
  return s/16.;
}
/* virtual photo studio: sky gradient plus soft boxes, blurred by roughness */
float panel(vec3 r, vec3 d, vec2 size, float soft){
  vec3 x=normalize(cross(vec3(0,1,0),d)), y=cross(d,x); float z=dot(r,d); if(z<=0.) return 0.;
  vec2 q=vec2(dot(r,x),dot(r,y))/z; vec2 e=smoothstep(size+soft, size-soft, abs(q)); return e.x*e.y; }
vec3 studio(vec3 r, float k){
  float soft=.04+k*.9;
  vec3 c=mix(vec3(.10,.11,.16), vec3(.55,.60,.75), smoothstep(-.4,.9,r.y));
  c+=vec3(3.2,3.1,2.9)*panel(r,normalize(vec3(-.6,.7,.5)),vec2(.45,.3),soft);
  c+=vec3(1.6,1.8,2.3)*panel(r,normalize(vec3(.9,.25,-.3)),vec2(.14,.9),soft);
  c+=vec3(1.4)*panel(r,normalize(vec3(.1,.35,1.)),vec2(.9,.06),soft);
  return c; }
void main(){
  if(catcher>0.){ float a=(1.-shadow())*catcher*smoothstep(6.,1.5,length(vP.xz)); O=vec4(0,0,0,a); return; }
  vec4 tx = useMap>0. ? texture(map,vT) : vec4(1);
  if(cut>0. && tx.a<.5) discard;
  vec3 base = lin(color)*lin(tx.rgb);
  vec3 N = normalize(vN), V = normalize(eye-vP);
  if(dot(N,V)<0.) N=-N;
  if(bump>0.){ vec3 q=vP*14.; float n0=noise(q);
    vec3 g=vec3(noise(q+vec3(.35,0,0))-n0, noise(q+vec3(0,.35,0))-n0, noise(q+vec3(0,0,.35))-n0);
    N=normalize(N-bump*g); }
  float s = shadow(), ndl = dot(N,sun);
  float dif = clamp((ndl+wrap)/(1.+wrap),0.,1.);
  vec3 H = normalize(sun+V);
  float a2 = pow(max(rough,.05),4.), nh=max(dot(N,H),0.);
  float D = a2/pow(nh*nh*(a2-1.)+1.,2.)/3.14159;
  float F = spec+(1.-spec)*pow(1.-max(dot(N,V),0.),5.);
  vec3 amb = mix(vec3(.16,.15,.19), vec3(.50,.54,.64), N.y*.5+.5);
  vec3 col = base*(amb*envK + vec3(1.05,1.0,.93)*dif*mix(.25,1.,s));
  col += base*vec3(.20,.30,.65)*pow(max(dot(N,normalize(vec3(.8,.1,-.6))),0.),2.)*.6;
  vec3 R = reflect(-V,N);
  vec3 gloss = vec3(min(D*F*max(ndl,0.),6.))*s + studio(R,rough)*F*(1.-rough*.6);
  float Fc = .04+.96*pow(1.-max(dot(N,V),0.),5.);
  gloss += coat*(studio(R,.03)*Fc + vec3(pow(nh,400.)*2.5*s));
  float a = alpha*tx.a;
  vec3 c = col*a + gloss*(a<1.? .8 : 1.);
  c = mix(c, .8+.2*(1.-exp(-(c-.8)*3.)), step(.8,c));
  O = vec4(pow(c,vec3(1./2.2)), a<1. ? clamp(a+dot(gloss,vec3(.25)),0.,1.) : 1.);
}`;

export interface Cam { eye: V3; at: V3; fov: number; shift?: [number, number] }

export class Renderer {
  gl: WebGL2RenderingContext; meshes: Mesh[] = []; sun = norm([-0.45, 0.85, 0.5]);
  private prog: WebGLProgram; private dprog: WebGLProgram; private fbo: WebGLFramebuffer;
  private depth: WebGLTexture; private white: WebGLTexture; private u: Record<string, WebGLUniformLocation | null> = {};
  private colors = new Map<string, V3>(); private size = 1536;
  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    this.prog = this.program(VS, FS);
    this.dprog = this.program(VS, `#version 300 es\nprecision mediump float; out vec4 O; void main(){O=vec4(1);}`);
    this.depth = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.size, this.size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    this.fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1);
    this.white = this.texture(c);
  }
  private program(vs: string, fs: string) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    return p;
  }
  texture(src: HTMLCanvasElement) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  add(geo: Geo, mat: Mat) { const m = new Mesh(this.gl, geo, mat); this.meshes.push(m); return m; }
  private rgb(hex: string): V3 {
    let v = this.colors.get(hex);
    if (!v) { const n = parseInt(hex.slice(1), 16); v = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; this.colors.set(hex, v); }
    return v;
  }
  private draw(m: Mesh) {
    const n = m.count < 0 ? m.total : Math.min(m.count - (m.count % 3), m.total);
    if (!n) return;
    this.gl.bindVertexArray(m.vao);
    this.gl.drawElements(this.gl.TRIANGLES, n, this.gl.UNSIGNED_INT, 0);
  }
  render(cam: Cam) {
    const gl = this.gl, cv = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const L = mul(ortho(4.6, 1, 24), lookAt(scale(this.sun, 10), [0, 0, 0]));
    const loc = (p: WebGLProgram, k: string) => {
      const key = (p === this.prog ? '' : 'd_') + k;
      if (!(key in this.u)) this.u[key] = gl.getUniformLocation(p, k);
      return this.u[key];
    };
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.size, this.size);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.dprog);
    gl.uniformMatrix4fv(loc(this.dprog, 'VP'), false, L);
    for (const m of this.meshes) {
      if (!m.visible || !m.shadow || m.mat.catcher || (m.mat.alpha ?? 1) < 1) continue;
      gl.uniformMatrix4fv(loc(this.dprog, 'M'), false, m.matrix); this.draw(m);
    }
    // colour pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog);
    const P = perspective(cam.fov, w / Math.max(h, 1), 0.1, 60);
    if (cam.shift) { P[8] = -cam.shift[0]; P[9] = -cam.shift[1]; }
    const u = (k: string) => loc(this.prog, k);
    gl.uniformMatrix4fv(u('VP'), false, mul(P, lookAt(cam.eye, cam.at)));
    gl.uniformMatrix4fv(u('L'), false, L);
    gl.uniform3fv(u('eye'), cam.eye); gl.uniform3fv(u('sun'), this.sun);
    gl.uniform1i(u('map'), 0); gl.uniform1i(u('sm'), 1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const clear = (m: Mesh) => !!m.mat.catcher || (m.mat.alpha ?? 1) < 1;
    for (const pass of [false, true]) {
      gl.depthMask(!pass);
      for (const m of this.meshes) {
        if (!m.visible || clear(m) !== pass) continue;
        const k = m.mat;
        gl.uniformMatrix4fv(u('M'), false, m.matrix);
        gl.uniform3fv(u('color'), this.rgb(k.color));
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, k.map ?? this.white);
        const f: [string, number][] = [['useMap', k.map ? 1 : 0], ['rough', k.rough ?? 0.5], ['spec', k.spec ?? 0.03], ['coat', k.coat ?? 0],
          ['wrap', k.wrap ?? 0], ['alpha', k.alpha ?? 1], ['cut', k.cut ? 1 : 0], ['catcher', k.catcher ?? 0], ['bump', k.bump ?? 0], ['envK', k.env ?? 1]];
        for (const [n, v] of f) gl.uniform1f(u(n), v);
        this.draw(m);
      }
    }
    gl.depthMask(true); gl.bindVertexArray(null);
  }
}
