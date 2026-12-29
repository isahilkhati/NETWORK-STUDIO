(function(){
  'use strict';
  const icons={
    laptop:`<rect x="9" y="9" width="46" height="33" rx="4" fill="#1e3147"/>
      <rect x="13" y="13" width="38" height="25" rx="2" fill="#091522" stroke="none"/>
      <path d="M10 42h44l7 9v3H3v-3z" fill="#263d54"/><path d="M3 51h58M27 47h10M19 20l5 5-5 5m10 0h10"/>`,
    switch:`<path d="M5 26l11-13h33l10 13v19l-10 6H15L5 45z" fill="#1a3046"/>
      <rect x="5" y="26" width="54" height="19" rx="3" fill="#102338"/>
      <path d="M12 32h6v6h-6zm11 0h6v6h-6zm11 0h6v6h-6zm11 0h6v6h-6zM24 19h15"/>`,
    router:`<path d="M6 21v21a26 11 0 0 0 52 0V21" fill="#1a344c"/>
      <ellipse cx="32" cy="21" rx="26" ry="11" fill="#234861"/>
      <path d="M20 20h24m-5-4 5 4-5 4M25 16l-5 4 5 4M13 39h3m4 1h3m5 1h3"/>`,
    server:`<path d="M10 13l8-7h35v42l-8 9H10z" fill="#263d54"/>
      <path d="M45 13l8-7M45 13v44" />
      ${[13,28,43].map(y=>`<rect x="9" y="${y}" width="36" height="14" rx="2" fill="#122637"/><path d="M16 ${y+7}h1m6 0h1m6 0h8"/>`).join('')}`,
    shield:`<path d="M32 4Q43 12 55 13v16q-1 19-23 31Q10 48 9 29V13Q21 12 32 4Z" fill="#152d42"/>
      <path d="M32 10Q22 17 15 18v11q1 15 17 24z" fill="#32516e" stroke="none"/><path d="M21 30l8 8 14-15" stroke-width="4"/>`,
    storage:`<path d="M10 16v32a22 9 0 0 0 44 0V16" fill="#1b374d"/>
      <ellipse cx="32" cy="16" rx="22" ry="9" fill="#294762"/><path d="M10 26a22 9 0 0 0 44 0M10 37a22 9 0 0 0 44 0"/>`,
    cloud:`<path d="M18 49a14 14 0 0 1-1-28 16 16 0 0 1 31 4 12 12 0 0 1-1 24z" fill="#193449"/>
      <path d="M23 33h17m-5-5 5 5-5 5m-7 1h-6"/>`
  };
  function device(label){
    if(/switch|dist |access|port|core/i.test(label)) return icons.switch;
    if(/gate|firewall|IPS|IDS|filter|limiter|DAI|bastion|verifier|monitor/i.test(label)) return icons.shield;
    if(/R\d|router|VTEP|NAT|path|resolver/i.test(label)) return icons.router;
    if(/cache|table|pool|capture|logs|mailbox|jar|inbox/i.test(label)) return icons.storage;
    if(/ISP|WAN|network|LAN|provider|internet|upstream|CDN/i.test(label)) return icons.cloud;
    if(/host|sender|browser|reader|operator|client|admin|PC|app|peer|laptop|user|team|VM |editor|analyst/i.test(label))return icons.laptop;
    return icons.server;
  }
  // Positions are in thousandths of the board width, so resizing preserves progress.
  function segment(x1,x2,curve) {
    const mid=(x1+x2)/2;
    return `M${x1} 89 Q${mid} ${89-curve*2} ${x2} 89`;
  }
  function create(root,stage,onStage) {
    root.innerHTML=`<div class="travel-tools">
      <button type="button" data-restart aria-label="Replay entire flow">↻ Replay</button>
      <button type="button" data-play>Pause</button>
      <button type="button" data-back aria-label="Previous event">←</button>
      <button type="button" data-next aria-label="Next event">→</button>
      <select aria-label="Animation speed"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>
    </div>
    <div class="travel-map">
      <svg class="travel-cables" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1000 160"></svg>
      <div class="travel-nodes"></div>
      <div class="travel-packet" aria-hidden="true"><span></span><svg viewBox="0 0 26 20"><rect x="1" y="1" width="24" height="18" rx="4"/><path d="M2 3l11 8L24 3M2 18l8-9m14 9-8-9"/></svg></div>
    </div>
    <div class="travel-progress"></div>
    <div class="travel-info"><small></small><strong></strong><div lang="hi-Latn"></div></div>`;
    const get=s=>root.querySelector(s);
    const play=get('[data-play]'),back=get('[data-back]'),next=get('[data-next]');
    const packet=get('.travel-packet'),wire=get('.travel-cables'),nodes=get('.travel-nodes');
    const bar=get('.travel-progress'),speed=get('select');
    const map=get('.travel-map');
    const caption=get('.travel-packet span');
    let compact=false;
    const resize=new ResizeObserver(([entry])=>{
      compact=entry.contentRect.width<460;
      if(beats) {drawWires();paint()}
    });
    resize.observe(map);
    let devices,beats,x,index,progress,playing=true,visible=false,last=0,frame,curve;
    const observer=new IntersectionObserver(entries=>{
      visible=entries.at(-1).isIntersecting;
      sync();
    },{threshold:0.12});
    observer.observe(root);
    function sync(){
      cancelAnimationFrame(frame);
      last=0;
      play.disabled=PacketEngine.isPaused;
      play.textContent=PacketEngine.isPaused?'Paused':playing?'Pause':progress===1&&index===beats.length-1?'Run':'Play';
      if(visible&&playing&&!PacketEngine.isPaused) frame=requestAnimationFrame(tick);
    }
    function tick(now){
      if(!root.isConnected) return;
      if(last) progress=Math.min(1,progress+Math.min(100,now-last)*Number(speed.value)/3500);
      last=now;
      paint();
      if(progress<1) frame=requestAnimationFrame(tick);
      else if(index+1<beats.length) show(index+1,true);
      else {playing=false;sync()}
    }
    function paint(){
      const {from,to,kind}=beats[index];
      const t=Math.min(1,progress*1.45);
      const f=kind==='loss'?t*.53:t;
      const pos=x[from]+(x[to]-x[from])*f;
      packet.style.left=pos/10+'%';
      packet.style.top=(89-4*curve*f*(1-f))+'px';
      caption.style.left='calc(50% + '+(Math.max(0,150-pos)-Math.max(0,pos-850))*(compact?0.23:0)+'px)';
      packet.classList.toggle('arrived',t===1);
      packet.classList.toggle('vanish',kind==='loss'&&t>.94);
      nodes.children[to].classList.toggle('arrived',t===1&&kind!=='loss');
      bar.children[index].style.setProperty('--fill',progress*100+'%');
    }
    function drawWires(){
      const {from,to}=beats[index];
      const bend=compact?41:devices.length===2?26:0;
      const arc=(a,b)=>Math.abs(a-b)>1?48:bend;
      curve=arc(from,to);
      const links=new Set(),connected=new Set();
      for(const b of beats) {
        if(b.from===b.to) continue;
        const a=Math.min(b.from,b.to),end=Math.max(b.from,b.to);
        connected.add(a).add(end);
        links.add(segment(x[a],x[end],arc(a,end)));
      }
      // Keep the unreachable destination visible beyond a dropped packet.
      for(let j=1;j<x.length;j++) {
        if(!connected.has(j)) links.add(segment(x[j-1],x[j],bend));
      }
      wire.innerHTML=[...links].map(link=>`<path d="${link}"/>`).join('')+
        (from!==to?`<path class="travel-active" d="${segment(x[from],x[to],curve)}"/>`:'');
    }
    function show(i,auto,fromForm=false){
      index=i;
      progress=auto&&!PacketEngine.isPaused?0:0.345;
      playing=auto;
      const {from,to,tag,why,kind}=beats[i];
      if(stage>=0&&!fromForm) onStage(i);
      root.dataset.kind=kind;
      root.dataset.event=i;
      back.disabled=!i;
      next.disabled=i===beats.length-1;
      const jump=Math.abs(to-from);
      drawWires();
      [...nodes.children].forEach((el,j)=>el.className=j===from?'source':j===to?'target':'');
      packet.querySelector('span').textContent=tag;
      packet.classList.toggle('stationary',!jump);
      get('.travel-info small').textContent=`${i+1} / ${beats.length} · ${devices[from]}${jump?' → '+devices[to]:''}`;
      get('.travel-info strong').textContent=tag;
      get('.travel-info div').textContent=why;
      bar.innerHTML=beats.map((_,j)=>`<i style="--fill:${j<i?100:0}%"></i>`).join('');
      paint();
      sync();
    }
    function load(story,selected){
      devices=story.devices;
      beats=story.beats;
      const n=devices.length;
      x=devices.map((_,i)=>n===2?170+i*660:(i+.5)*1000/n);
      nodes.innerHTML=devices.map((label,i)=>`<div style="left:${x[i]/10}%"><svg viewBox="0 0 64 64" aria-hidden="true">${device(label)}</svg><b>${label}</b></div>`).join('');
      nodes.style.setProperty('--count',n);
      show(Math.min(selected,beats.length-1),true,true);
    }
    play.onclick=()=>{
      if(!playing&&progress===1) show(0,true);
      else {playing=!playing;sync()}
    };
    back.onclick=()=>show(index-1,false);
    next.onclick=()=>show(index+1,false);
    get('[data-restart]').onclick=()=>show(0,true);
    return {load,sync,seek:i=>show(i,false),destroy(){cancelAnimationFrame(frame);observer.disconnect();resize.disconnect()}};
  }
  window.PacketPlayer={create};
})();
