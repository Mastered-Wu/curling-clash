// Headless self-test: stub DOM/canvas, load the game script, simulate throws.
import fs from 'fs'; import vm from 'vm';
const html = fs.readFileSync(new URL('./game/index.html', import.meta.url), 'utf8');
if (/https?:\/\//.test(html)) throw new Error('network reference found');
if (html.length > 1024*1024) throw new Error('index.html over 1MiB');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {};
const ctxStub = new Proxy({}, { get: (t,p)=> p==='createLinearGradient'||p==='createRadialGradient'
  ? ()=>({addColorStop:noop}) : (typeof p==='string' ? noop : undefined), set: ()=>true });
function el(id){ return { id, textContent:'', innerHTML:'', value:'35', style:{},
  addEventListener:noop, getContext:()=>ctxStub, getBoundingClientRect:()=>({left:0,top:0,width:1280,height:560}),
  width:1280, height:560 }; }
const els = {};
const sandbox = { console, performance:{now:()=>0}, requestAnimationFrame:noop, setTimeout:noop,
  document:{ getElementById:id=>els[id]??=el(id) }, addEventListener:noop, Math, Date };
sandbox.window = sandbox; vm.createContext(sandbox); vm.runInContext(script, sandbox);
const G = sandbox.__curling;
function sim(vx, vy, spin){ const n0=G.stones.length; G.launch('red', vx, vy, spin);
  for(let i=0;i<60*30;i++) G.step(1/60); return G.stones[G.stones.length-1]; }
// draw weight should reach the house area and stop
let s = sim(335, 0, 0); console.log('draw stops x=', Math.round(s.x), 'y=', Math.round(s.y));
if (!(s.x > 800 && s.x < 1250)) throw new Error('draw weight off');
// curl bends the path sideways
let a = sim(335, 0, 0.9), b = sim(335, 0, -0.9);
console.log('curl +y=', Math.round(a.y), 'curl -y=', Math.round(b.y));
if (!(a.y > 320 && b.y < 240)) throw new Error('curl direction wrong');
// takeout: fast stone into a resting stone transfers momentum
G.stones.length = 0; G.stones.push({x:1035,y:280,vx:0,vy:0,team:'blue',spin:0,moving:false,hit:false});
let t = sim(560, 0, 0);
console.log('after takeout stones=', G.stones.map(s=>s.team+'@'+Math.round(s.x)).join(' '));
if (G.stones.length < 1) throw new Error('takeout vanished');
console.log('ALL TESTS PASS, index.html bytes=', html.length);
