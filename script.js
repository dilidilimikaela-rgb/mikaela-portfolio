// Small helper: keeps the page in step with the component below.
class DCLogic {
  constructor(p) { this.props = p; }
  setState(f) { const o = typeof f === 'function' ? f(this.state) : f; if (o) { Object.assign(this.state, o); render(); } }
}
let page, spots = [];
function render() { if (!page) return; const v = page.renderVals(); spots.forEach(f => f(v)); }

class Component extends DCLogic {
constructor(p) {
super(p);
this.state = { step: 4, frame: 7, playing: false, auto: true, motion: false };
this.stage = el => { if (el === this.el) return; if (this.kill) { this.kill(); this.kill = null; } this.el = el; if (el) this.kill = this.hero(el); };
}
componentDidMount() {
this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
this.onMq = () => this.setMotion(!this.mq.matches);
this.mq.addEventListener('change', this.onMq);
this.setMotion(!this.mq.matches);
let n = 0;
this.t = setInterval(() => { n++; this.setState(s => {
if (!s.motion) return null;
const o = {};
if (s.playing) o.frame = (s.frame + 1) % 11;
if (s.auto && n % 3 === 0) o.step = s.step % 4 + 1;
return o;
}); }, 900);
}
componentWillUnmount() { clearInterval(this.t); if (this.mq) this.mq.removeEventListener('change', this.onMq); if (this.kill) this.kill(); this.kill = null; this.el = null; }
setMotion(on) { this.on = on; this.setState(on ? { motion: true, playing: true } : { motion: false, playing: false, frame: 7 }); if (on && this.go) this.go(); }
hero(el) {
const cv = n => el.querySelector('[data-c=' + n + ']'), P = cv('paint'), S = cv('snow'), K = cv('ink'), img = el.querySelector('img');
const host = el.parentElement, calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = 0, H = 0, dpr = 1, raf = 0, seen = true, dead = false, gl = null, u = {}, mx = 0, my = 0, tx = 0, ty = 0, wind = 0, clock = 0, last = 0, ink = 0, inkOn = !calm;
const sx = S.getContext('2d'), kx = K.getContext('2d');
// Painting: near figures shift more than the background, lanterns flicker.
const setup = () => {
if (dead || gl) return;
const g = P.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
if (!g) return;
const sh = (t, c) => { const o = g.createShader(t); g.shaderSource(o, c); g.compileShader(o); return o; };
const pr = g.createProgram();
g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
g.attachShader(pr, sh(g.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D i;uniform vec2 o,s,m;uniform float t;
float e(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return exp(-dot(d,d)*1.1);}
float near(vec2 p){float a=e(p,vec2(.27,.72),vec2(.24,.42))+e(p,vec2(.24,.2),vec2(.09,.17));float b=e(p,vec2(.70,.80),vec2(.18,.38))+e(p,vec2(.665,.40),vec2(.09,.14));return min(1.,a*.8+b*1.05);}
void main(){vec2 p=o+v*s;float z=1.075+.03*sin(t*.16);vec2 c=o+s*vec2(.62,.4);p=c+(p-c)/z;
float d=near(p);p-=m*(d-.3)*vec2(.017,.012);p.x+=sin(t*.21)*.004*(1.-d);
vec3 k=texture2D(i,clamp(p,.001,.999)).rgb;
float f=.5+.28*sin(t*2.3)+.14*sin(t*5.7+1.)+.08*sin(t*11.3);
float l=e(p,vec2(.80,.43),vec2(.085,.15)),w=e(p,vec2(.30,.09),vec2(.11,.14))*.45;
float b=dot(k,vec3(.3,.59,.11));
k*=1.+(l+w)*smoothstep(.25,.8,b)*(f-.5)*.34;
k+=vec3(1.,.62,.26)*e(p,vec2(.80,.43),vec2(.2,.3))*(.035+.075*f);
gl_FragColor=vec4(k,1.);}`));
g.linkProgram(pr);
if (!g.getProgramParameter(pr, g.LINK_STATUS)) return;
g.useProgram(pr);
g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); const a = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
g.bindTexture(g.TEXTURE_2D, g.createTexture());
[[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(q => g.texParameteri(g.TEXTURE_2D, q[0], q[1]));
try { g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img); } catch (err) { return; }
['o', 's', 'm', 't'].forEach(n => { u[n] = g.getUniformLocation(pr, n); });
gl = g; size(); paint(); P.style.opacity = 1;
};
const lost = () => { gl = null; P.style.opacity = 0; };
P.addEventListener('webglcontextlost', lost);
const paint = () => {
if (!gl || !W) return;
const iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(W / iw, H / ih), vw = W / (iw * k), vh = H / (ih * k);
gl.viewport(0, 0, P.width, P.height);
gl.uniform2f(u.o, (1 - vw) * .68, (1 - vh) * .24); gl.uniform2f(u.s, vw, vh); gl.uniform2f(u.m, mx, my); gl.uniform1f(u.t, clock);
gl.drawArrays(gl.TRIANGLES, 0, 3);
};
// Snow: many small far flakes, a few large soft ones close to the viewer.
const dot = document.createElement('canvas'); dot.width = dot.height = 64;
{ const c = dot.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
let fl = [];
const seed = () => { const n = Math.round(Math.min(190, 60 + W * H / 9000)); fl = Array.from({ length: n }, (_, i) => { const z = Math.pow(i / n, 2.6); return { x: Math.random() * W, y: Math.random() * H, z, r: 1.6 + z * 13 + Math.random() * 1.6, v: 22 + z * 92 + Math.random() * 14, w: Math.random() * 6.3, a: z > .55 ? .2 : .35 + Math.random() * .5 }; }); };
const snow = dt => {
sx.setTransform(dpr, 0, 0, dpr, 0, 0); sx.clearRect(0, 0, W, H);
fl.forEach(f => {
f.y += f.v * dt; f.x += (Math.sin(clock * .7 + f.w) * 12 + 10 + wind * (40 + f.z * 160)) * dt;
if (f.y > H + 20) { f.y = -20; f.x = Math.random() * W; } if (f.x > W + 20) f.x = -20; if (f.x < -20) f.x = W + 20;
sx.globalAlpha = f.a; sx.drawImage(dot, f.x - f.r - mx * f.z * 26, f.y - f.r - my * f.z * 18, f.r * 2, f.r * 2);
}); sx.globalAlpha = 1;
};
// Opening: broad brush strokes uncover the painting.
let strokes = [];
const coat = () => {
kx.setTransform(dpr, 0, 0, dpr, 0, 0); kx.globalCompositeOperation = 'source-over'; kx.fillStyle = getComputedStyle(el).backgroundColor; kx.fillRect(0, 0, W, H);
const n = 7, th = H / n * 1.75;
strokes = Array.from({ length: n }, (_, i) => ({ y: (i + .5) * H / n, dir: i % 2 ? -1 : 1, at: i * .2, th, p: 0, hair: Array.from({ length: 64 }, (_, j) => ({ o: (j / 63 - .5) * th, w: th / 64 * (1 + Math.random() * 2.6), s: Math.random() * .16, a: .35 + Math.random() * .65 })) }));
};
const sweep = t => {
kx.setTransform(dpr, 0, 0, dpr, 0, 0); kx.globalCompositeOperation = 'destination-out'; kx.lineCap = 'round';
strokes.forEach(q => {
let p = Math.max(0, Math.min(1, (t - q.at) / .95)); p = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
if (p <= q.p) return;
const L = W * 1.3, X = v => q.dir > 0 ? -W * .1 + v * L : W * 1.1 - v * L, Y = (v, o) => q.y + o + Math.sin(v * 3.1) * H * .05 - (v - .5) * H * .07;
q.hair.forEach(h => { const a = Math.max(0, q.p - h.s), z = Math.max(0, p - h.s); if (z <= a) return; kx.globalAlpha = h.a; kx.lineWidth = h.w; kx.beginPath(); kx.moveTo(X(a), Y(a, h.o)); kx.lineTo(X((a + z) / 2), Y((a + z) / 2, h.o)); kx.lineTo(X(z), Y(z, h.o)); kx.stroke(); });
q.p = p;
});
K.style.opacity = t < 1.7 ? 1 : Math.max(0, 1 - (t - 1.7) / .7);
if (t > 2.4) { inkOn = false; kx.clearRect(0, 0, W, H); K.style.opacity = 0; }
};
const size = () => {
W = el.clientWidth; H = el.clientHeight; if (!W || !H) return;
dpr = Math.min(1.5, window.devicePixelRatio || 1);
[P, S, K].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
seed(); if (inkOn) { coat(); ink = 0; } snow(0); paint();
};
const tick = now => {
raf = 0; if (dead) return;
const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
if (!this.on && !inkOn) return;
clock += dt;
const ix = Math.sin(clock * .33) * .55, iy = Math.sin(clock * .27 + 1) * .4;
mx += ((this.held ? tx : ix) - mx) * .045; my += ((this.held ? ty : iy) - my) * .045; wind *= .97;
paint(); snow(dt);
if (inkOn && (gl || img.complete)) { ink += dt; sweep(ink); }
if (seen) raf = requestAnimationFrame(tick);
};
const go = this.go = () => { if (!raf && !dead && seen) { last = 0; raf = requestAnimationFrame(tick); } };
const move = e => { const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1; wind = Math.max(-1.2, Math.min(1.2, wind + (x - tx) * .9)); tx = x; ty = (e.clientY - b.top) / b.height * 2 - 1; this.held = true; };
const out = () => { this.held = false; };
host.addEventListener('pointermove', move); host.addEventListener('pointerleave', out);
const ro = new ResizeObserver(() => { if (el.clientWidth !== W || el.clientHeight !== H) size(); }); ro.observe(el);
const io = new IntersectionObserver(q => { seen = q[q.length - 1].isIntersecting; if (seen) go(); }); io.observe(el);
size();
if (img.complete && img.naturalWidth) setup(); else img.addEventListener('load', setup, { once: true });
if (!calm) go();
return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', out); P.removeEventListener('webglcontextlost', lost); };
}
renderVals() {
const s = this.state, v = {};
v.stage = this.stage;
v.theme = ['b', 'c'].includes(this.props.theme) ? this.props.theme : 'a';
v.motion = s.motion ? 'on' : 'off';
v.flipMotion = () => this.setMotion(!s.motion);
v.motionLabel = s.motion ? 'Pause motion' : 'Play motion';
v.x_a = 'calc(-' + Math.min(s.frame, 7) + ' * 12.5%)';
v.toggle = () => { if (s.playing && s.motion) this.setState({ playing: false, frame: 7 }); else { this.setState({ playing: true }); if (!s.motion) this.setMotion(true); } };
v.playLabel = s.playing ? 'Pause Drawing' : 'Play Drawing';
[1, 2, 3, 4].forEach(k => {
const on = s.step === k;
v['step_' + k] = () => this.setState({ step: k, auto: false });
v['son_' + k] = on ? 'true' : 'false'; v['op_' + k] = on ? 1 : 0;
v['sbg_' + k] = on ? 'var(--acc)' : 'transparent'; v['sfg_' + k] = on ? 'var(--ink)' : '#fff'; v['pad_' + k] = on ? '20px' : '0px';
});
return v;
}
}

page = new Component({});
document.querySelectorAll('*').forEach(el => {
  for (const a of [...el.attributes]) {
    if (a.name.startsWith('data-bind-')) { const name = a.name.slice(10), t = a.value; let was; spots.push(v => { const now = t.replace(/\{\{(\w+)\}\}/g, (_, k) => v[k]); if (now !== was) el.setAttribute(name, was = now); }); el.removeAttribute(a.name); }
    else if (a.name === 'data-click') el.addEventListener('click', () => page.renderVals()[a.value]());
    else if (a.name === 'data-text') spots.push(v => { if (el.textContent !== v[a.value]) el.textContent = v[a.value]; });
    else if (a.name === 'data-ref') page.stage(el);
  }
});
render();
page.componentDidMount();
// Once the first screen is ready, fetch the rest so nothing appears blank while scrolling.
addEventListener('load', () => document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }));
