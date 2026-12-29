// Cursor positioning stays native. The trail and click flames share one canvas.
function createFlameTrail(canvas) {
  const ctx=canvas.getContext('2d');
  const particles=[];
  let last=null, frame=0, dirty=null, enabled=false;
  const rand=(low,high)=>low+Math.random()*(high-low);

  // Rasterize the layered, curved tongues just once, not on every pointer event.
  function sprite(lean) {
    const tile=document.createElement('canvas');
    tile.width=80; tile.height=112;
    const c=tile.getContext('2d');
    c.translate(40,88);
    c.scale(2,2);
    const halo=c.createRadialGradient(0,-6,0,0,-6,19);
    halo.addColorStop(0,'#ff5909a0');
    halo.addColorStop(1,'#ff0b1200');
    c.fillStyle=halo;
    c.fillRect(-20,-26,40,38);
    const heat=c.createLinearGradient(0,-40,0,4);
    heat.addColorStop(0,'#93001b99');
    heat.addColorStop(.46,'#e30b2a');
    heat.addColorStop(.8,'#ff6613');
    heat.addColorStop(1,'#ffce67');
    c.fillStyle=heat;
    c.beginPath();
    c.moveTo(0,4);
    c.bezierCurveTo(-15,1,-6,-13,-11,-19);
    c.quadraticCurveTo(-6,-17,-5,-13);
    c.bezierCurveTo(-8,-27,lean+6,-25,lean,-41);
    c.bezierCurveTo(lean+13,-28,-1,-22,6,-16);
    c.quadraticCurveTo(10,-19,9,-23);
    c.bezierCurveTo(13,-16,11,3,0,4);
    c.fill();
    c.fillStyle='#ffad26';
    c.fill(new Path2D('M0 3Q-8 1 -5 -11L-3 -8Q-3 -16 3 -24Q0 -16 5 -10Q9 0 0 3'));
    c.fillStyle='#fff1a2';
    c.fill(new Path2D('M0 3Q-5 1 0 -10Q6 1 0 3'));
    return tile;
  }
  const sprites=[sprite(-8),sprite(1),sprite(6)];
  function resize() {
    const ratio=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.ceil(innerWidth*ratio);
    canvas.height=Math.ceil(innerHeight*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    dirty=null;
  }
  function clear() {
    if(dirty) ctx.clearRect(...dirty);
    dirty=null;
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame=0;
    particles.length=0;
    last=null;
    clear();
  }
  function paint(now) {
    frame=0;
    clear();
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(let i=particles.length-1;i>=0;i--) {
      const p=particles[i];
      const t=Math.max(0,(now-p.born)/p.life);
      if(t>=1) { particles.splice(i,1); continue; }
      const x=p.x+p.drift*t+Math.sin(p.phase+t*7)*3*t;
      const y=p.y-p.rise*t;
      const size=p.size*(1-t*.84);
      ctx.globalAlpha=(1-t*t)*.9;
      if(p.spark) {
        ctx.fillStyle=t<.5?'#ffe59a':'#ff7421';
        ctx.fillRect(x,y,1.6*size,3.6*size);
      } else {
        ctx.drawImage(p.image,x-20*size,y-44*size,40*size,56*size);
      }
      x0=Math.min(x0,x-21*size); x1=Math.max(x1,x+21*size);
      y0=Math.min(y0,y-45*size); y1=Math.max(y1,y+13*size);
    }
    if(particles.length) {
      dirty=[Math.floor(x0)-2,Math.floor(y0)-2,Math.ceil(x1-x0)+5,Math.ceil(y1-y0)+5];
      frame=requestAnimationFrame(paint);
    }
  }
  function emit(x,y,now,spark,drift=rand(-12,12)) {
    if(particles.length>=80) particles.shift();
    particles.push({x,y,born:now,spark,life:rand(210,390),phase:rand(0,6.28),
      image:sprites[Math.floor(rand(0,3))],size:rand(.44,.95),
      rise:spark?rand(27,58):rand(9,23),drift});
  }
  function ignite(x,y) {
    if(!enabled) return;
    const now=performance.now();
    for(let i=-2;i<=2;i++) {
      emit(x+i*3,y,now,false,i*9);
      emit(x,y,now,true,i*18+rand(-6,6));
    }
    if(!frame) frame=requestAnimationFrame(paint);
  }
  function move(e) {
    if(!e.isPrimary) return;
    const x=e.clientX,y=e.clientY,now=performance.now();
    if(!last||now-last.time>100) { last={x,y,time:now}; return; }
    const dist=Math.hypot(x-last.x,y-last.y);
    if(dist<4) return;
    const count=Math.min(12,Math.max(1,Math.ceil(dist/7)));
    for(let i=0;i<count;i++) {
      const f=i/count;
      const px=x+(last.x-x)*f;
      const py=y+(last.y-y)*f;
      emit(px,py,now,false);
      if(Math.random()<.45) emit(px,py,now,true);
    }
    last={x,y,time:now};
    if(!frame) frame=requestAnimationFrame(paint);
  }
  function setTrail(on) {
    if(enabled===on) return;
    enabled=on;
    const action=on?'addEventListener':'removeEventListener';
    document[action]('pointermove',move,{passive:true,capture:true});
    window[action]('resize',resize);
    window[action]('blur',reset);
    document[action]('visibilitychange',reset);
    if(on) resize();
    else { reset(); canvas.width=canvas.height=1; }
  }
  return {setTrail,ignite};
}
