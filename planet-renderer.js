// A single WebGL context renders the seven chart thumbnails and the live globe.
// Longitude wraps over a seamless height map. The weather layer drifts independently.
(() => {
  'use strict';
  const vertex = `
    attribute vec2 point;
    varying vec2 pos;
    void main() {
      pos = point;
      gl_Position = vec4(point,0.,1.);
    }`;

  const fragment = `
    precision highp float;
    varying vec2 pos;
    uniform sampler2D field;
    uniform vec3 sea, land, air;
    uniform float seed, clock, tilt, style, turn, level;

    float noise(vec2 p) { return texture2D(field,p).r; }
    vec2 rotate(vec2 p,float a) {
      return mat2(cos(a),sin(a),-sin(a),cos(a))*p;
    }
    float terrain(vec2 p) {
      return noise(p)*.72 + noise(p*2.+.3)*.2 + noise(p*6.)*.08;
    }
    void main(){
      float r2 = dot(pos,pos);
      if(r2>1.) discard;
      vec3 n=vec3(pos, sqrt(1.-r2));
      vec3 axis = vec3(rotate(pos, tilt), n.z);
      vec2 uv = vec2(atan(axis.x,axis.z),asin(axis.y))*.15915494 + vec2(seed+turn,seed*.37);
      vec3 sun=normalize(vec3(-.86,.62,.24));
      float light=dot(n,sun);
      float day=smoothstep(-.22,.34,light);
      float rim=pow(1.-n.z, 3.);
      float relief=terrain(uv);
      float fine=noise(uv*5.);
      float wet=1.-smoothstep(level-.008,level+.004,relief);
      float shore=exp(-abs(relief-level)*62.);
      float ice=smoothstep(.72,1.,abs(axis.y)+.28*(fine-.4));
      vec3 base=mix(land*.57,vec3(1.,.91,.78),smoothstep(level,.91,relief));
      base+=land*(.39*noise(uv*2.)+.18*fine);
      base=mix(base,sea*(.36+1.1*relief)+air*.21*shore,wet);
      base=mix(base,vec3(.93,.92,1.),ice);
      // Directional relief and cloud shadow along the light vector.
      vec2 stepUV=.0013*rotate(sun.xy,tilt);
      float slope=terrain(uv-stepUV)-terrain(uv+stepUV);
      float detail=clamp(.93+3.3*slope+.26*(fine-.5),.36,1.55);
      vec2 wind=uv*vec2(1.,2.)+vec2(.25+clock*.00092,.42);
      wind.x+=.035*sin(axis.y*9.+seed)+.027*noise(wind);
      float vapor=noise(wind);
      float cloud=smoothstep(.53,.83,vapor+.13*(noise(wind*3.)-.5));
      float shadow=smoothstep(.51,.75,noise(wind-stepUV*3.));
      float spec=pow(max(0.,dot(n,normalize(sun+vec3(0.,0.,1.)))),26.);
      float cities=smoothstep(.58,.85,noise(uv*23.))*smoothstep(.45,.69,fine)*shore;
      if(style==1.) {
        // Gas giants: sheared bands break up around storm fronts.
        float lat=axis.y+.15*(vapor-.5)+.04*(fine-.5);
        float band=noise(vec2(uv.x,lat*1.95))*.45+.22*sin(lat*19.+seed)+.11*sin(lat*46.)+.28;
        base=mix(sea,land,band)+vec3(.29)*smoothstep(.65,1.,band)+.15*(fine-.5);
        cloud*=.4;
        wet=0.;
        cities=0.;
        detail=.93+slope;
      } else if(style==2.) {
        // Volcanic crust and incandescent fractures.
        base=mix(land*.46,land,relief);
        cloud*=.24;
        cities=shore*(.28+fine*.69);
        wet=0.;
      } else if(style==3.) {
        base=mix(land*.45,air*1.15,relief)+.2*shore;
        wet*=.23;
        cloud*=.45;
      }
      vec3 rock=base*mix(detail,1.,wet)*(1.-.36*shadow);
      vec3 lit=mix(rock,vec3(1.,.97,.98)*(.69+.48*vapor),cloud*.84);
      vec3 color=lit*(.045+.99*pow(max(.0001, .5*(light+sqrt(light*light+.025))),.56))+.046*sea;
      color+=spec*vec3(1.,.92,.8)*(.08+.47*wet)*(1.-cloud);
      color+=vec3(1.,.56,.2)*cities*(1.9-1.57*day)*(1.-cloud);
      color+=air*(.066+.14*day)*pow(1.-n.z,1.24);
      color+=mix(air,vec3(1.),.48)*rim*(.23+1.18*day);
      gl_FragColor=vec4(color,1.);
    }`;

  const surfaces = {
    // Deep sea, mineral tint, atmosphere, geology, waterline
    medieval:     ['262468','9b83cd','98abff',0,.52],
    renaissance:  ['135965','e59f63','ffd28c',0,.48],
    baroque:      ['6a2b23','ffc467','ffac63',1,.47],
    classical:    ['4c768a','efd6a4','fff5cd',3,.49],
    romantic:     ['471840','ed758d','ff95ad',0,.53],
    modern:       ['063363','48e0d6','60efff',0,.57],
    contemporary: ['311974','ac9bfe','8d90ff',1,.46],
    blues:        ['42203d','d8885a','ffb572',0,.48],
    jazz:         ['452041','ea9960','ffcb91',1,.51],
    rock:         ['6c1622','eb4632','ff6341',2,.54],
    soul:         ['902629','ffb431','ffd576',2,.52],
    hiphop:       ['113c42','99ca55','d4f889',0,.51],
    electronic:   ['164776','64d9ed','5de9ff',3,.53],
    pop:          ['641656','ff6fbb','ff91da',1,.52],
    vinyl:        ['512933','c68b53','ffc87c',1,.5],
    radio:        ['0a595b','7ae8c6','58ffd6',0,.54],
    cassette:     ['6a2325','fd8752','ffb088',2,.51],
    tv:           ['153765','70c2f9','a0dcff',1,.53],
    film:         ['274650','e29b4b','ffdc91',0,.44],
    game:         ['134943','7ed441','deff88',3,.55],
    internet:     ['2a3084','809dea','a3c7ff',0,.52]
  };

  const canvas = document.createElement('canvas');
  canvas.className = 'globe-surface';
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: true });
  let ready = false, current = null, motion = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = new Image();
  const uniforms = {};

  // Match the projected equator to the orbital plane used by the chart.
  const tilt = -6 * Math.PI / 180;

  // WebGL can be unavailable on local files or after a context loss. Precompute
  // a spherical lookup so dragging changes longitude only, never the lighting.
  const software = document.createElement('canvas');
  software.className = 'globe-surface';
  const width = 1024, height = width / 2;
  let lookup = null, texture = null;

  function project(size) {
    software.width = software.height = size;
    const context = software.getContext('2d');
    const frame = context.createImageData(size,size);
    const coords = new Int32Array(size*size), light = new Float32Array(size*size);
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    for (let i=0;i<coords.length;i++) {
      const x = 2*((i%size)+.5)/size-1, y = 1-2*(Math.floor(i/size)+.5)/size;
      const r = 1-x*x-y*y;
      if (r<=0) continue;
      const z = Math.sqrt(r);
      const u = .5+Math.atan2(x*cos-y*sin,z)/(2*Math.PI);
      const v = .5-Math.asin(x*sin+y*cos)/Math.PI;
      coords[i] = Math.floor(v*(height-1))*width+Math.floor(u*width);
      light[i] = .095+Math.sqrt(Math.max(0,.06-.78*x+.57*y+.22*z));
      frame.data[4*i+3] = 255;
    }
    return {context,frame,coords,light};
  }

  // Seeded, wrapping octaves keep both sides of the date line continuous.
  function landscape(id) {
    const [sea,land,air,style,level] = surfaces[id];
    const colors = [sea,land,air].map(hex=>hex.match(/../g).map(v=>parseInt(v,16)));
    let seed = Object.keys(surfaces).indexOf(id)+1;
    const terrain = new Float32Array(width*height);
    for (let n=8;n<=width;n*=2) {
      const field = Float32Array.from({length:n*n/2},()=> (seed=seed*16807%2147483647)/2147483647-.5);
      const amplitude = .45*Math.pow(8/n,.45);
      for (let i=0;i<terrain.length;i++) {
        const x=(i%width)*n/width, y=Math.floor(i/width)*n/width;
        const x0=Math.floor(x), x1=(x0+1)%n, a=x-x0, b=y-Math.floor(y);
        const p=Math.floor(y)*n, q=(p+n)%field.length;
        terrain[i]+=amplitude*((field[p+x0]*(1-a)+field[p+x1]*a)*(1-b)
                            +(field[q+x0]*(1-a)+field[q+x1]*a)*b);
      }
    }
    const rgb = new Uint8ClampedArray(terrain.length*3);
    for(let i=0;i<terrain.length;i++){
      const lat = Math.cos(Math.PI*Math.floor(i/width)/height);
      const h = terrain[i]+.5;
      const band = style===1 ? .28*Math.sin(37*lat+terrain[i]*4) : 0;
      const t = Math.max(0,Math.min(1,.5+(h+band-level)*(style===1?1.6:6)));
      const high = Math.max(0,(h-.62)*2.6);
      for(let c=0;c<3;c++)
        rgb[i*3+c]=colors[0][c]*(1-t)+colors[1][c]*t+colors[2][c]*high;
    }
    return {id,rgb};
  }

  function drawSoftware(){
    motion=0;
    if(!current || ready)return;
    const {target,world,turn}=current;
    const size=Math.min(880,Math.max(320,Math.ceil(target.clientWidth*devicePixelRatio)));
    if(!lookup || software.width!==size)lookup=project(size);
    if(texture?.id!==world.id)texture=landscape(world.id);
    const {frame,coords,light,context}=lookup;
    const offset=Math.round(turn*width), mask=width-1;
    const pixels=frame.data, rgb=texture.rgb;
    for(let i=0;i<coords.length;i++){
      if(!light[i])continue;
      const p=coords[i], k=((p & ~mask) | ((p+offset) & mask))*3;
      pixels[4*i]=rgb[k]*light[i];
      pixels[4*i+1]=rgb[k+1]*light[i];
      pixels[4*i+2]=rgb[k+2]*light[i];
    }
    context.putImageData(frame,0,0);
    if(software.parentNode!==target)target.append(software);
  }

  function setup() {
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program,'point');
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,map);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const name of ['sea','land','air','seed','clock','tilt','style','turn','level']) {
      uniforms[name] = gl.getUniformLocation(program,name);
    }
    ready = true;
    if (current) begin();
  }

  function render(world, size, time, turn) {
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0,0,size,size);
    }
    const params = surfaces[world.id];
    const seed = Object.keys(surfaces).indexOf(world.id) + 1;
    ['sea','land','air'].forEach((key,i) => {
      gl.uniform3fv(uniforms[key],params[i].match(/../g).map(v => parseInt(v,16)/255));
    });
    gl.uniform1f(uniforms.seed,seed*.287);
    gl.uniform1f(uniforms.tilt,tilt);
    gl.uniform1f(uniforms.style,params[3]);
    gl.uniform1f(uniforms.level,params[4]);
    gl.uniform1f(uniforms.clock,time);
    gl.uniform1f(uniforms.turn,turn);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  function begin() {
    cancelAnimationFrame(motion);
    const { world, target } = current;
    software.remove();
    lookup=texture=null;
    target.append(canvas);
    const size = Math.min(2160,Math.ceil(target.clientWidth * devicePixelRatio));
    const start = performance.now() - 1000*(current.time||0);
    let last = -Infinity;
    function tick(now) {
      if (!reduced && !current.still) motion = requestAnimationFrame(tick);
      if (now - last < 41 || document.hidden) return;
      last = now;
      const t = current.time = (now-start)/1000;
      render(world,size,t,current.turn);
    }
    tick(start);
  }

  window.addEventListener('resize', () => {
    if (current) ready ? begin() : drawSoftware();
  });
  window.PlanetRenderer = {
    show(world,target) {
      current = {world,target,turn:0};
      if (ready) begin();
      else if (!motion) motion=requestAnimationFrame(drawSoftware);
    },
    audition(on) {
      if (!current) return;
      current.still=on;
      if (ready) begin();
    },
    rotate(turn) {
      if (!current) return;
      current.turn = turn;
      if (ready && reduced) render(current.world, canvas.width, 0, turn);
      if (!ready && !motion) motion=requestAnimationFrame(drawSoftware);
    },
    tilt() { return tilt; },
    stop() {
      current = null;
      cancelAnimationFrame(motion);
      motion=0;
      software.remove();
      lookup=texture=null;
      canvas.remove();
    },
    // Bake chart previews with the same lighting, including a no-WebGL fallback.
    preview(world,size) {
      if (!ready) return null;
      render(world,size,0,0);
      return canvas.toDataURL('image/webp',.93);
    }
  };
  if (gl && location.protocol !== 'file:') {
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      ready = false;
      cancelAnimationFrame(motion);
      canvas.remove();
      motion=requestAnimationFrame(drawSoftware);
    });
    canvas.addEventListener('webglcontextrestored',setup);
    map.onload = setup;
    map.src = 'assets/space/relief.webp';
  }
})();
