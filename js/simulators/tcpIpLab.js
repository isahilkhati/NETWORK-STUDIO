(() => {
  'use strict';
  const layers=['Application','Transport','Internet','Link'];
  const osi=['Application','Presentation','Session','Transport','Network','Data link','Physical'];
  const profiles=[
    ['HTTP','TCP',80,'GET /index.html','200 OK'],
    ['DNS','UDP',53,'A lab.example','192.0.2.8'],
    ['SSH','TCP',22,'SSH version','SSH version'],
    ['SMTP','TCP',25,'EHLO mail.example','250 OK']
  ];
  const beat=(from,to,tag,why,kind,layer)=>({from,to,tag,why,kind:kind||(to<from?'reply':to===from?'local':'send'),layer});
  const here=(at,tag,why,layer)=>beat(at,at,tag,why,'local',layer);
  const stop=(at,tag,why)=>beat(at,at,tag,why,'block');
  const flow=(devices,beats,extra={})=>({devices:devices.split('|'),beats:beats.filter(Boolean),...extra});

  function wrap([mode,length]) {
    const [app,proto,port]=profiles[mode];
    const overhead=mode?8:20;
    const bytes=[length,length+overhead,length+overhead+20,Math.max(64,length+overhead+38)];
    const frame=['Data',proto,'IPv4','Ethernet'];
    const info=[`${app} message`, `51000 → ${port}`, '192.0.2.8', 'Next-hop MAC'];
    const names=['Payload',mode?'Datagram':'Segment','Packet','Frame'];
    return flow('Client|Gateway|Server',[
      here(0,app,`App ne ${length} bytes ka message banaya. Abhi isme network headers nahi hain.`,0),
      here(0,proto,`${proto} ne ${overhead} bytes jode. Port ${port} se server sahi application chunta hai.`,1),
      here(0,'IPv4','IPv4 ne 20 bytes ka header joda. Destination IP doosre network ke server ka hai.',2),
      beat(0,1,'Frame','Ethernet ne gateway ka MAC lagaya. Frame pehle router tak jaata hai.',null,3),
      beat(1,2,'New frame','Gateway ne TTL kam kiya aur naye link ke liye MAC addresses badle. Destination IP wahi hai.',null,3),
      here(2,'IPv4','Server ne link header aur trailer hata diye. IPv4 destination ab local hai.',2),
      here(2,proto,`IP header hata. ${proto} ne port ${port} par sahi socket ko data diya.`,1),
      here(2,app,`Headers hatne ke baad app ko original ${length} bytes mile.`,0)
    ],{frame,info,names,bytes});
  }

  function service([p,t,d]) {
    const [app,protocol,port,request,answer]=profiles[p];
    const chosen=['TCP','UDP'][t],target=[80,53,22,25][d];
    const ok=chosen===protocol&&target===port;
    return flow('Client|Server OS|Service',[
      beat(0,1,`${chosen} ${target}`,`Client ${app} ke liye ${chosen} port ${target} use kar raha hai. Server OS dono fields check karega.`),
      ok?beat(1,2,app,`Sahi socket mila. ${request} ab ${app} service ko mila.`):stop(1,'Mismatch',`${app} ka listener is example mein ${protocol} port ${port} par hai. Transport aur port match karo.`),
      ok&&beat(2,0,'Reply',`Server ka jawab ${answer} client ko waapas mil gaya.`)
    ],{ok,rows:[['Service',app],['Transport',chosen],['Destination',target],['Expected',`${protocol} / ${port}`]]});
  }

  function compare([m]) {
    const group=[0,0,0,1,2,3,3];
    const tags=['HTTP','TLS','Session','TCP','IP','Ethernet','Signal'];
    const notes=[
      'Browser HTTP request likhta hai. TCP/IP mein yeh Application ka kaam hai.',
      'TLS request bytes ko protect karta hai. OSI se compare karein toh yeh presentation jaisa kaam hai.',
      'App session state sambhalti hai, jaise login cookie. TCP/IP mein yeh bhi Application mein hai.',
      'TCP ports se streams alag karta hai aur bytes ko order mein rakhta hai.',
      'IP destination aur routing sambhalta hai. Yeh TCP/IP ki Internet layer hai.',
      'Ethernet frame mein next hop ka MAC aata hai. Yeh Link layer ka hissa hai.',
      m?'Radio signal se bits access point tak jaate hain.':'Ethernet cable par signal se bits switch tak jaate hain.'
    ];
    if(m){tags[5]='Wi-Fi';notes[5]='Wi-Fi frame local radio link ke liye addresses jodta hai.'}
    return flow(m?'Laptop|Access point':'Laptop|Switch',notes.map((note,i)=>
      beat(0,i===6?1:0,tags[i],note,null,group[i])),{group,tags});
  }

  function sockets([status]) {
    const ready=status===0,port=status===1?8080:443;
    return flow('Client|Server OS|Web app',[
      here(2,'socket()','Server app ne kernel se TCP endpoint maanga. Is example mein uska descriptor 3 hai.'),
      beat(2,1,'bind()',`Server ne socket ko local port ${port} se joda. Sirf bind karne se connections accept nahi hote.`),
      status!==2&&here(1,'listen()',`Ab port ${port} par incoming connections queue ho sakte hain.`),
      beat(0,1,'connect()','Client port 443 par connection maangta hai. Kernel matching listener dhoondhta hai.'),
      ready?beat(1,0,'SYN + ACK','Listener mil gaya. Server ne handshake ka jawab diya.'):beat(1,0,'RST',status===1?'Listener 8080 par hai. Port 443 par koi nahi sun raha.':'Socket bind hua hai lekin listen() call nahi hua.','block'),
      ready&&beat(0,1,'ACK','Handshake complete. Naya connection accept queue mein hai.'),
      ready&&beat(1,2,'accept()','App ko naya descriptor 4 milta hai. Descriptor 3 ab bhi naye clients sun sakta hai.'),
      ready&&beat(2,0,'send()','App connected socket par data bhejti hai. Client recv() se bytes padhta hai.')
    ],{port,ready});
  }

  function lifecycle([cache,fault]) {
    return flow('Browser|DNS|Router|Web server',[
      !cache&&beat(0,1,'DNS query','Browser ko lab.example ka IP chahiye. Resolver se poochha.'),
      !cache&&beat(1,0,'A record','Resolver se 192.0.2.8 mila. Ab server ka address pata hai.'),
      cache&&here(0,'Cache hit','IP browser ke cache mein hai. DNS lookup ka round trip bach gaya.'),
      beat(0,2,'SYN','Client ne port 443 ke liye SYN banaya. Pehle local gateway ko frame mila.'),
      fault===1?stop(2,'No route','Gateway ke paas destination ka route nahi hai. Server tak SYN nahi gaya.'):beat(2,3,'TCP 443','Router naye frame mein wahi IP packet server tak forward karta hai.'),
      fault!==1&&beat(3,0,'SYN + ACK','Server ka response gateway se hote hue browser tak aata hai.'),
      fault!==1&&beat(0,3,'ACK','TCP connection ban gaya. Ab encrypted session start ho sakta hai.'),
      fault!==1&&beat(0,3,'ClientHello','Browser TLS options aur server name bhejta hai.'),
      fault!==1&&beat(3,0,'Certificate','Server apni identity ka proof bhejta hai. Browser usko verify karta hai.'),
      fault===2&&stop(0,'TLS failed','Certificate ka naam match nahi hua. Browser ne HTTP request rok di.'),
      !fault&&beat(0,3,'HTTPS GET','TLS handshake complete. Ab encrypted request server tak jaati hai.'),
      !fault&&beat(3,0,'200 OK','Browser ne response decrypt kiya. HTML mil gaya aur page render hua.')
    ],{fault});
  }
  const lessons=[
    ['Build a packet, layer by layer','Change the payload and watch each header appear, then disappear at the server.',
      [['Message',['HTTP over TCP','DNS over UDP']],['Payload',{min:32,max:1024,value:128}]],wrap],
    ['Find the right service','Choose a service, then match its transport and destination port.',
      [['Service',['HTTP','DNS','SSH','SMTP']],['Transport',['TCP','UDP']],['Port',['80','53','22','25']]],service],
    ['Seven layers, four groups','Select an OSI layer to see where its job fits in the TCP/IP model.',
      [['Local link',['Ethernet','Wi-Fi']]],compare],
    ['Inside a listening socket','Break the server setup and find out where the connection stops.',
      [['Server setup',['Listening on 443','Wrong port · 8080','Skip listen()']]],sockets],
    ['From a click to a web page','Follow an HTTPS request. Try a cached address or interrupt the connection.',
      [['DNS cache',['Empty','Warm']],['Network condition',['Healthy','Missing route','Wrong certificate']]],lifecycle]
  ];


  const stats=rows=>`<div class="ip-stats">${rows.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
  function inspection(root,lesson,story){
    const {beats,frame,bytes,info,names,group,tags}=story;
    let selected=-1;
    function draw(i) {
      const {layer,tag}=beats[i];
      if(lesson===0){
        const blocks=frame.slice(0,layer+1).map((name,j)=>`<span data-tone="${j}">${name} <b>${j?(j===3?14:bytes[j]-bytes[j-1]):bytes[0]} B</b></span>`).reverse();
        if(layer===3) {
          if(bytes[2]<46) blocks.push(`<span data-tone="3">Pad ${46-bytes[2]} B</span>`);
          blocks.push('<span data-tone="3">FCS 4 B</span>');
        }
        root.innerHTML=`<div class="ip-layers">${layers.map((name,j)=>`<button data-tone="${j}" data-seek="${i<4?j:7-j}" aria-pressed="${j===layer}"><small>0${4-j} / ${name}</small><b>${j===3&&i===4?'Server MAC':info[j]}</b></button>`).join('')}</div>
          <div class="ip-size"><span>${i<4?'Encapsulation':i===4?'Forwarding':'Decapsulation'}</span><b>${names[layer]} · ${bytes[layer]} B</b></div>
          <div class="ip-bytes">${blocks.join('')}</div><div class="ip-note">IPv4 and TCP use 20-byte headers here. Ethernet includes the FCS.</div>`;
      } else if(lesson===1) {
        root.innerHTML=stats(story.rows)+`<div class="ip-check ${story.ok?'ok':''}">${story.ok?'✓ Service matched':'Check the transport and port for this service.'}</div>`;
      } else if(lesson===2) {
        root.innerHTML=`<div class="ip-pair"><small>OSI model</small><small>TCP/IP model</small>
          ${osi.map((name,j)=>`<button data-tone="${group[j]}" data-seek="${j}" aria-pressed="${i===j}" style="grid-row:${j+2};grid-column:1">${7-j} · ${name}</button>`).join('')}
          ${layers.map((name,j)=>`<button data-tone="${j}" data-seek="${group.indexOf(j)}" aria-pressed="${layer===j}" style="grid-row:${group.indexOf(j)+2}/span ${group.filter(n=>n===j).length};grid-column:2">${name}<b>${tags.filter((_,k)=>group[k]===j).join(' / ')}</b></button>`).join('')}</div>
          <div class="ip-note">A functional comparison. TLS and sessions can span several responsibilities.</div>`;
      } else {
        const accepted=story.ready&&i>=6;
        const seen=beats.slice(0,i+1);
        const has=label=>seen.some(b=>b.tag===label);
        const rows=lesson===3?
          [['FD 3',has('listen()')?'Listening':i?'Bound':'Created'],['Server port',i?story.port:'—'],['FD 4',accepted?'Connected':'—'],['Client',tag==='RST'?'Refused':i>=5?'Connected':has('connect()')?'Connecting':'Idle']]:
          [['DNS',i||tag==='Cache hit'?'Resolved':'Query'],['TCP',has('ACK')?'Connected':tag==='No route'?'Failed':has('SYN')?'Opening':'—'],['TLS',has('HTTPS GET')?'Verified':tag==='TLS failed'?'Rejected':has('ClientHello')?'Checking':'—'],['HTTP',has('200 OK')?'200 OK':has('HTTPS GET')?'GET':'—']];
        root.innerHTML=stats(rows)+`<div class="ip-trace">${beats.map((b,j)=>`<button data-seek="${j}" aria-pressed="${j===i}" data-kind="${b.kind}">${j+1} · ${b.tag}</button>`).join('')}</div>`;
      }
      if(selected>=0) root.querySelector('[data-seek="'+selected+'"]')?.focus({preventScroll:true});
      selected=-1;
    }
    return {draw,select(n){selected=n}};
  }
  let current;
  function mount(container,index){
    const [title,goal,controls,model]=lessons[index];
    container.innerHTML=`<section class="bench ip6">
      <div class="ip-nav"><button aria-pressed="true" data-mode="lesson">Lesson lab</button><button aria-pressed="false" data-mode="ocean">Ocean routes</button><button data-clear>↻ Reset</button></div>
      <div class="ip-main">
        <div class="bench-title"><div><small>TCP/IP &nbsp; / &nbsp; 06.0${index+1}</small><h3>${title}</h3></div></div>
        <div class="bench-goal">${goal}</div>
        <div class="bench-inputs">${controls.map(([label,s],i)=>`<div data-field="${i}"><label for="ip-opt-${i}">${label}</label>`+
          (Array.isArray(s)?`<select id="ip-opt-${i}">${s.map((item,j)=>`<option value="${j}">${item}</option>`).join('')}</select>`:
          `<output></output><input type="range" min="${s.min}" max="${s.max}" value="${s.value}" id="ip-opt-${i}">`)+'</div>').join('')}</div>
        <section class="travel" aria-label="Animated TCP/IP walkthrough"></section>
        <div class="ip-view"></div>
      </div>
      <div class="ip-ocean" hidden></div>
    </section>`;
    const one=s=>container.querySelector(s);
    const inputs=[...container.querySelectorAll('.bench-inputs input,.bench-inputs select')];
    const view=one('.ip-view'),ocean=one('.ip-ocean'),main=one('.ip-main');
    let display,sea;
    const player=PacketPlayer.create(one('.travel'),0,i=>display.draw(i));
    function run(){
      const state=inputs.map(el=>Number(el.value));
      if(index===0) one('output').textContent=state[1]+' B';
      const story=model(state);
      display=inspection(view,index,story);
      display.draw(0);
      player.load(story,0);
    }
    one('.bench-inputs').oninput=run;
    view.onclick=e=>{
      const btn=e.target.closest('[data-seek]');
      if(!btn)return;
      const n=Number(btn.dataset.seek);
      display.select(n);
      player.seek(n);
    };
    const tabs=[...container.querySelectorAll('[data-mode]')];
    for(const tab of tabs)tab.onclick=()=>{
      const map=tab.dataset.mode==='ocean';
      main.hidden=map;
      ocean.hidden=!map;
      tabs.forEach(btn=>btn.setAttribute('aria-pressed',btn===tab));
      if(map&&!sea) sea=oceanMap(ocean);
      sea?.sync();
    };
    one('[data-clear]').onclick=()=>{
      if(!ocean.hidden) return sea.reset();
      inputs.forEach(el=>el.value=el.type==='range'?el.defaultValue:0);
      run();
    };
    current={sync(){player.sync();sea?.sync()},destroy(){player.destroy();sea?.destroy()}};
    run();
  }
  window.TcpIpLab={mount,sync:()=>current?.sync(),dispose(){current?.destroy();current=null}};


  function oceanMap(root){
    const line={
      atlantic:'M378 88 Q235 24 102 128',
      main:'M620 183 Q531 198 480 143 T378 88',
      backup:'M620 183 C591 303 456 355 395 292 S225 124 378 88',
      local:'M620 183 Q699 185 684 265'
    };
    const cities=[['na',102,128,'US East'],['europe',378,88,'Frankfurt'],['mumbai',620,183,'Mumbai'],['nearby',684,265,'CDN']];
    root.innerHTML=`<div class="bench-title"><div><small>Route simulator / Mumbai</small><h3>Across the ocean</h3></div></div>
      <div class="bench-goal">Send a request from Mumbai. Cut the main cable and see which destinations stay reachable.</div>
      <div class="ip-options">
        <label>Content source<select id="ocean-src-dropdown"><option value="na">US East</option><option value="europe">Frankfurt</option><option value="nearby">Mumbai CDN</option></select></label>
        <button data-cut aria-pressed="false">Cut main cable</button>
        <button data-backup aria-pressed="true">Backup on</button>
      </div>
      <div class="ip-world">
      <svg viewBox="0 0 760 330" id="ocean-cables-svg" aria-label="Illustrative fibre routes from Mumbai to Europe and North America">
        <defs><pattern id="ip-land" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#425573"/></pattern></defs>
        <g fill="url(#ip-land)" stroke="#35455a">
          <path d="M0 40L48 17 113 29 150 18 179 39 151 65 183 80 126 108 105 139 83 153 97 188 61 171 28 135 2 122Z M102 191L136 186 197 211 184 250 147 276 123 321 111 265 78 216Z M198 3L270 4 254 36 212 63 198 38Z"/>
          <path d="M321 109L332 87 361 86 354 63 392 20 414 25 397 54 432 44 461 23 543 19 591 34 665 16 760 35V153L735 131 700 177 699 209 663 160 640 167 619 204 589 153 545 138 563 161 518 179 483 133 450 143 436 117 400 106 391 122 365 103 340 121Z M346 57L337 41 329 75 349 80Z"/>
          <path d="M333 128L395 119 426 137 467 139 490 191 522 192 479 232 473 264 435 294 413 289 404 240 383 203 337 206 310 177Z M503 231L484 263 494 270 508 247Z"/>
        </g>
        ${Object.entries(line).map(([name,d])=>`<path id="ip-${name}" class="ip-line" d="${d}"/>`).join('')}
        ${cities.map(([id,x,y,name])=>`<g data-city="${id}" transform="translate(${x} ${y})"><circle r="13" opacity=".24"/><circle r="6"/><text y="-22">${name}</text></g>`).join('')}
        <g class="ip-break" visibility="hidden"><circle r="13"/><path d="M-5 -5L5 5M5 -5L-5 5"/></g>
        <g class="ip-pulse"><circle r="15" opacity=".26"/><rect x="-10" y="-7" width="20" height="14" rx="3"/><path d="M-9 -5L0 1 9 -5" fill="none" stroke="#0c1520" stroke-width="2"/></g>
      </svg>
      <div class="ip-key"><span>Request</span><span>Reply</span><span>Backup</span><span>Cut</span></div>
      </div>
      <div class="ip-readout"></div>
      <div class="ip-actions"><button data-flight>Pause</button><button data-replay>↻ Replay</button><small></small></div>
      <div class="ip-explain" lang="hi-Latn"></div>
      <div class="ip-note">Illustrative routes and round-trip times. Animation speed is scaled for teaching.</div>`;
    const one=s=>root.querySelector(s);
    const source=one('select'),cutBtn=one('[data-cut]'),backupBtn=one('[data-backup]'),play=one('[data-flight]');
    const pulse=one('.ip-pulse'),broken=one('.ip-break'),readout=one('.ip-readout'),phase=one('.ip-actions small');
    const links=Object.fromEntries(Object.keys(line).map(k=>[k,one('#ip-'+k)]));
    const lengths=Object.fromEntries(Object.entries(links).map(([k,p])=>[k,p.getTotalLength()]));
    let cut=false,backup=true,paused=false,visible=false,frame,last=0,elapsed,route,total,failed,duration;
    const observer=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;sync()});
    observer.observe(one('.ip-world'));
    function move(el,path,distance){
      const pt=links[path].getPointAtLength(distance);
      el.setAttribute('transform',`translate(${pt.x} ${pt.y})`);
    }
    move(broken,'main',lengths.main*.49);
    function draw(){
      const progress=Math.min(1,elapsed/duration);
      const returning=!failed&&progress>.5;
      let pos=total*(failed?progress:returning?2-2*progress:2*progress);
      for(const key of route){
        if(pos<=lengths[key]+.01){move(pulse,key,pos);break}
        pos-=lengths[key];
      }
      const end=progress===1;
      pulse.style.fill=end&&failed?'#ff6175':returning?'#64efb7':'#6edcff';
      phase.textContent=end?(failed?'No reply':'Delivered'):returning?'Reply to Mumbai':'Request sent';
    }
    function tick(now){
      if(last)elapsed+=Math.min(100,now-last);
      last=now;
      draw();
      if(elapsed<duration)frame=requestAnimationFrame(tick);
      else sync();
    }
    function sync(){
      cancelAnimationFrame(frame);
      last=0;
      const end=elapsed>=duration;
      play.disabled=PacketEngine.isPaused||end;
      play.textContent=PacketEngine.isPaused?'Paused':end?'Done':paused?'Play':'Pause';
      if(visible&&!root.hidden&&!paused&&!end&&!PacketEngine.isPaused)frame=requestAnimationFrame(tick);
    }
    function replay(){elapsed=0;paused=false;draw();sync()}
    function render(){
      const local=source.value==='nearby',us=source.value==='na';
      const reroute=cut&&!local&&backup;
      failed=cut&&!local&&!backup;
      route=local?['local']:[reroute?'backup':'main'];
      if(us&&!failed)route.push('atlantic');
      total=failed?lengths.main*.49:route.reduce((sum,key)=>sum+lengths[key],0);
      duration=failed?2300:local?3200:us?7700:5400;
      if(reroute)duration+=2000;
      for(const [key,link] of Object.entries(links)){
        link.classList.toggle('active',route.includes(key));
        link.classList.toggle('cut',cut&&key==='main');
        link.classList.toggle('alternate',key==='backup'&&backup);
      }
      broken.setAttribute('visibility',cut?'visible':'hidden');
      for(const marker of root.querySelectorAll('[data-city]'))marker.classList.toggle('active',marker.dataset.city===source.value||marker.dataset.city==='mumbai');
      cutBtn.setAttribute('aria-pressed',cut);
      cutBtn.textContent=cut?'Repair main cable':'Cut main cable';
      backupBtn.setAttribute('aria-pressed',backup);
      backupBtn.textContent=backup?'Backup on':'Backup off';
      const ms=(us?220:125)+(reroute?95:0);
      readout.innerHTML=stats([['Path',local?'Metro':failed?'Offline':reroute?'Backup':'Main'],['Est. RTT',local?'4 ms':failed?'Timeout':ms+' ms'],['Ocean links',local?0:failed?'Cut':route.length]]);
      one('.ip-explain').textContent=local?'Content Mumbai ke cache mein hai. Request ko samundar paar karna hi nahi pada.':
        failed?'Mumbai aur Europe ka link cut hai aur backup off hai. Packet break par rukta hai. Backup on karke dobara dekho.':
        reroute?'Main cable cut hai. Ab packet Africa ke south se ghoom kar jaata hai. Lamba route lagbhag 95 ms extra leta hai.':
        us?'Pehle Mumbai se Frankfurt, phir Atlantic paar karke US East. Green reply reverse path se Mumbai lautega.':
        'Server Frankfurt mein hai. US East tak jaane ki zaroorat nahi, isliye round trip chhota hai.';
      replay();
    }
    source.onchange=render;
    cutBtn.onclick=()=>{cut=!cut;render()};
    backupBtn.onclick=()=>{backup=!backup;render()};
    for(const mark of root.querySelectorAll('[data-city]'))mark.onclick=()=>{
      source.value=mark.dataset.city==='mumbai'?'nearby':mark.dataset.city;
      render();
    };
    play.onclick=()=>{paused=!paused;sync()};
    one('[data-replay]').onclick=replay;
    render();
    return {sync,reset(){source.value='na';cut=false;backup=true;render()},destroy(){observer.disconnect();cancelAnimationFrame(frame)}};
  }

})();
