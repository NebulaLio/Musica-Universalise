// Rebuild the seamless relief map and three nebulae with node + sharp.
const sharp = require('sharp');
const fs = require('node:fs');
const out = 'assets/space';
fs.mkdirSync(out, { recursive: true });
const { floor, sin, cos, atan2, hypot, pow, abs, exp } = Math;
let seed = 2027;
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
const lattice = Float32Array.from({ length: 65536 }, () => random() * 2 - 1);
const mix = (a,b,t) => a + (b-a)*t;
const smooth = x => x*x*(3-2*x);
const sat = x => Math.min(1, Math.max(x, 0));

function noise(x, y, period = 256) {
  const X = floor(x), Y = floor(y), mask = Math.min(period, 256) - 1;
  const a = X & mask, b = (X+1) & mask;
  const c = (Y & mask) * 256, d = ((Y+1) & mask) * 256;
  const t = smooth(x-X);
  return mix(mix(lattice[a+c], lattice[b+c], t), mix(lattice[a+d], lattice[b+d], t), smooth(y-Y));
}
function fractal(x, y, count = 8, roughness = .59, period = 256) {
  let a = .57, value = 0;
  for (let i=0; i<count; i++) {
    value += a * noise(x, y, period);
    x = 2*x+7.31;
    y = 2*y+3.19;
    a *= roughness;
    period *= 2;
  }
  return value;
}

function terrain() {
  const size = 1024, data = Buffer.alloc(size*size);
  for (let p=0; p<data.length; p++) {
    const x = (p%size)*8/size, y = floor(p/size)*8/size;
    const a = fractal(x,y,5,.6,8), b = fractal(y+3,x,5,.6,8);
    const height = fractal(x+.59*b,y+.54*a,9,.65,8);
    data[p] = 255*sat(.51+.45*height+.08*a+.026*(random()-.5));
  }
  return sharp(data,{raw:{width:size,height:size,channels:1}}).webp({quality:95}).toFile(out+'/relief.webp');
}

function nebula(kind) {
  const width=2048, height=1536;
  const data = Buffer.alloc(width*height*3);
  const colors = {
    art: [[48,98,182],[164,90,201],[255,185,107]],
    pop: [[157,45,131],[227,85,107],[255,159,74]],
    media: [[27,95,174],[21,176,165],[131,241,212]]
  }[kind];
  for (let p=0; p<width*height; p++) {
    const x=(p%width)/width*4-2, y=floor(p/width)/height*3-1.5;
    const X=x-.23*y, Y=y+.23*x, r=hypot(X,Y*1.32), t=atan2(Y*1.32,X);
    const a=fractal(3*x,3*y,6), b=fractal(3*y+9,3*x,6);
    const u=x+.24*a, v=y+.22*b;
    const dust=fractal(5*u,5*v,9,.65);
    const cloud=fractal(4*u+.34*dust,4*v-.22*dust,9,.64);
    const strand=exp(-abs(cloud+.27*dust+.04)*14);
    const density=sat(.52+cloud*.62+dust*.38+strand*.16);
    const d=r+.17*cloud+.1*a;
    let gas, hue, hot;
    if (kind==='art') {
      const band=.5+.5*cos(t*2-d*7+1.5+a*.5);
      gas=(pow(band,4)*.85+.17)*exp(-r*r*.51)+.48*exp(-abs(Y+.06+cloud*.4)*2.8);
      hue=sat(.6+sin(t*2+1)*.38+.4*dust);
      hot=exp(-r*r*5);
    } else if (kind==='pop') {
      const band=abs(hypot(x-.28*y,(y+x*.24)*1.8)-.91+.15*cloud+.1*b);
      gas=.9*exp(-band*5)+.5*exp(-abs(y+x*.25+a*.45)*3);
      hue=sat(.3+.5*sin(3*t)+.3*dust);
      hot=.96*exp(-band*11)+.6*exp(-r*r*5);
    } else {
      const band=abs(y-.38*sin(x*3)+.42*b+.17*cloud);
      gas=.8*exp(-band*4)+.46*exp(-abs(x+.36*y+.32*a)*2);
      hue=sat(.52+.48*sin(t*3+1)+.45*cloud);
      hot=exp(-band*8)*.7;
    }
    const lum=(.085+gas)*pow(density,1.75)*(1.05+.62*strand)*(1+random()*.14);
    const glow=.68*exp(-r*r*9);
    for(let i=0;i<3;i++){
      const tint=mix(mix(colors[0][i], colors[1][i], hue),colors[2][i],sat(hot*.89));
      const bright=tint*lum+colors[2][i]*glow*(.22+density);
      data[3*p+i]=Math.min(255,bright+random()*2);
    }
  }
  return sharp(data,{raw:{width,height,channels:3}}).webp({quality:88}).toFile(out+'/'+kind+'.webp');
}
(async () => {
  await terrain();
  for (const field of ['art','pop','media']) await nebula(field);
})();
