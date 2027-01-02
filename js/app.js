// The original five-stage roadmap, with chapter and lesson counts derived from the dataset.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const main = $('content-container');
  const app = $('app');
  const mobile = matchMedia('(max-width: 900px)');
  const search = $('global-search-input');
  const chapters = window.NETWORKING_STUDIO_CHAPTERS;
  const parts = [
    [1, 6, 'Network foundations', 'Networks, devices, topologies and the OSI and TCP/IP models.', 'M12 8v5M5 16v-3h14v3M9 3h6v5H9zM2 16h6v5H2zM16 16h6v5h-6z'],
    [7, 11, 'Addressing & routing', 'MAC and IP addresses, subnets, routing and address translation.', 'M8 6h9a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h9M14 17l3 3-3 3M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'],
    [12, 15, 'Transport & security', 'Ports, sockets, TCP connections, UDP and secure sessions with TLS.', 'M3 7h17l-4-4m4 4-4 4m5 6H4l4-4m-4 4 4 4'],
    [16, 20, 'Application protocols', 'DNS, web requests, cookies, email, remote access and file transfers.', 'M2 4h20v16H2zM2 9h20M6 6.5h.1m3 0h.1M7 12l3 2.5L7 17m6 0h4'],
    [21, 23, 'Network defence', 'Enterprise networks, firewalls, tunnels and packet analysis with Wireshark.', 'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8 12l3 3 5-6']
  ].map(([start,end,title,desc,icon],i) => {
    const list = chapters.slice(start-1,end);
    return {id:i+1,title,desc,icon,list,count:list.reduce((n,c)=>n+c.screens.length,0)};
  });
  const num = n => String(n).padStart(2,'0');
  const lesson = (ch, i=0) => `#/chapter/${ch.id}/${i+1}`;
  const partUrl = p => `#/part/${p.id}`;
  const icon = path => `<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  const arrow = icon('M4 12h16m-6-6 6 6-6 6');
  const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const rich = value => esc(value).replace(/`([^`\n]+)`/g,'<code>$1</code>');
  const read = key => { try { return localStorage.getItem('sahil.studio.'+key); } catch { return null; } };
  const save = (key,val) => { try { localStorage.setItem('sahil.studio.'+key,val); } catch {} };
  const routes = new Map([['#/',{view:'overview',name:'Course overview'}],
    ['#/lectures',{view:'lectures',name:'Video lectures'}],
    ['#/about',{view:'about',name:'About Sahil'}],
    ['#/terminal',{view:'terminal',name:'Terminal lab'}],['#/wireshark',{view:'wireshark',name:'Wireshark lab'}]]);
  const sequence = [];
  for (const part of parts) {
    routes.set(partUrl(part),{view:'part',part,name:part.title});
    for (const ch of part.list) ch.screens.forEach((screen,index)=>{
      sequence.push(lesson(ch,index));
      routes.set(lesson(ch,index),{view:'chapter',part,ch,index,screen,name:screen.title});
    });
  }

  let route, current, focus=false, laser=false;
  function updateConnection() {
    const status=$('connection');
    const local=location.protocol==='file:';
    const state=local?'local':navigator.onLine?'online':'offline';
    status.dataset.state=state;
    status.textContent={local:'Local file',online:'Online',offline:'Offline'}[state];
    status.title=local?'Opened from this device':'Network status reported by your browser';
  }
  window.addEventListener('online',updateConnection);
  window.addEventListener('offline',updateConnection);
  window.addEventListener('pageshow',updateConnection);
  updateConnection();
  function menu(open) {
    app.classList.toggle('menu-open',open);
    $('main-wrapper').inert = mobile.matches && open;
    $('sidebar').inert = mobile.matches ? !open : focus;
    $('btn-toggle-sidebar').setAttribute('aria-expanded',!$('sidebar').inert);
  }
  function focusView(on) {
    focus=on;
    app.classList.toggle('focus-mode',on);
    $('btn-focus-mode').setAttribute('aria-pressed',on);
    $('btn-focus-mode').setAttribute('aria-label',on?'Exit focus view':'Focus view');
    $('btn-focus-mode').querySelector('span').textContent=on?'Exit focus':'Focus view';
    menu(false);
  }
  const touchTarget=$('laser');
  const {setTrail,ignite}=createFlameTrail($('flame-trail'));
  let touchId=null;
  function releaseTouch() {
    if(touchId===null) return;
    touchId=null;
    touchTarget.hidden=true;
    document.removeEventListener('pointermove',followTouch,true);
    document.removeEventListener('pointerup',endTouch,true);
    document.removeEventListener('pointercancel',endTouch,true);
  }
  function followTouch(e) {
    if(e.pointerId!==touchId) return;
    const underFinger=document.elementFromPoint(e.clientX,e.clientY);
    touchTarget.classList.toggle('hand',!!underFinger?.closest('a[href],button:enabled,summary,select:enabled,label[for],[role=button],.svg-clickable-node,.ws-packet-row,.ws-tree-header,[style*="cursor:pointer"],[style*="cursor: pointer"]'));
    touchTarget.style.transform=`translate3d(${e.clientX}px,${e.clientY}px,0)`;
    touchTarget.hidden=false;
  }
  function endTouch(e) {
    if(e.pointerId===touchId) releaseTouch();
  }
  function highlight(e) {
    if(!e.isPrimary || e.button!==0 || $('btn-laser').contains(e.target)) return;
    if(e.pointerType==='touch') {
      touchId=e.pointerId;
      followTouch(e);
      document.addEventListener('pointermove',followTouch,{capture:true,passive:true});
      document.addEventListener('pointerup',endTouch,true);
      document.addEventListener('pointercancel',endTouch,true);
    }
    ignite(e.clientX,e.clientY);
  }
  function point(on) {
    laser=on;
    $('btn-laser').setAttribute('aria-pressed',on);
    document.documentElement.classList.toggle('laser-mode',on);
    setTrail(on&&!PacketEngine.isPaused);
    releaseTouch();
    if(on) document.addEventListener('pointerdown',highlight,{capture:true,passive:true});
    else document.removeEventListener('pointerdown',highlight,true);
  }
  window.addEventListener('blur',releaseTouch);
  function motion() {
    const paused=PacketEngine.isPaused;
    window.LessonLabs.sync();
    window.TcpIpLab.sync();
    setTrail(laser&&!paused);
    $('btn-pause-motion').setAttribute('aria-pressed',paused);
    $('btn-pause-motion').innerHTML=icon(paused?'M7 4v16l12-8Z':'M8 5v14M16 5v14')+(paused?'Resume':'Pause')+' motion';
    main.querySelectorAll('svg').forEach(svg=>paused?svg.pauseAnimations?.():svg.unpauseAnimations?.());
  }
  function sidebar() {
    const {part,ch,index}=route;
    const term=search.value.toLowerCase().trim();
    const rows=[];
    let label='Course parts';
    if(term) {
      label='Search results';
      for(const c of chapters) {
        if((c.title+' '+c.desc+' Chapter '+c.id).toLowerCase().includes(term)) rows.push([lesson(c),c.id,c.title]);
        c.screens.forEach((s,i)=>{
          if((s.title+' '+s.summary+' '+s.concept).toLowerCase().includes(term)) rows.push([lesson(c,i),c.id+'.'+(i+1),s.title]);
        });
      }
      // Prioritise titles over incidental mentions in the lesson text.
      const rank = ([,,title]) => {
        const text = title.toLowerCase();
        return text===term ? 0 : text.startsWith(term) ? 1 : text.includes(term) ? 2 : 3;
      };
      rows.sort((a,b)=>rank(a)-rank(b));
    } else if(ch) {
      label='Chapter '+ch.id+' / Lessons';
      ch.screens.forEach((s,i)=>rows.push([lesson(ch,i),num(i+1),s.title]));
    } else if(part) {
      label='Part '+num(part.id)+' / Chapters';
      part.list.forEach(c=>rows.push([lesson(c),c.id,c.title]));
    } else {
      parts.forEach(p=>rows.push([partUrl(p),num(p.id),p.title]));
    }
    $('nav-label').textContent=label;
    $('nav-count').textContent=ch&&!term?`${index+1} / ${rows.length}`:rows.length;
    $('part-picker').value=part?partUrl(part):'#/';
    const nav=$('sidebar-scroll-list');
    nav.innerHTML=rows.map(([path,n,title])=>`<a class="row" href="${path}" ${path===current?'aria-current="page"':''}><span>${n}</span>${esc(title)}</a>`).join('')||'<p>No matching lessons.</p>';
    if(ch&&!term) nav.innerHTML+=`<a class="return" href="${partUrl(part)}">← All chapters in Part ${part.id}</a>`;
    nav.scrollTop=0;
    nav.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
    document.querySelectorAll('.tools a, .overview').forEach(a=>a.toggleAttribute('data-active',a.hash===current));
  }

  function overview() {
    const last=read('last');
    const resume=routes.get(last)?.screen;
    return `<section class="hero">
      ${studioGlobe()}
      <div class="hero-copy">
        <div class="eyebrow">Network security &nbsp;/&nbsp; Interactive course</div>
        <h1>Networking <span>Studio</span></h1>
        <p>Trace a packet from your Wi-Fi router to a web server. Explore ${chapters.length} chapters and ${sequence.length} lessons with hands-on labs.</p>
        <div class="buttons">
          <a class="primary" href="${resume?last:sequence[0]}">${resume?'Resume lesson':'Start Part 1'} ${arrow}</a>
          <button class="quiet" id="browse-all">All ${chapters.length} chapters ${icon('M12 4v16m-6-6 6 6 6-6')}</button>
        </div>
      </div>
    </section>
    <div class="study-resources">
      <section><div class="eyebrow">PDF · 8.5 MB</div><h2>Complete Networking Notes for Hackers</h2>
        <a class="quiet" download href="assets/Networking_for_Hackers_Ethical_Rizzu-v3.pdf">Download PDF ${icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5')}</a></section>
      <section><div class="eyebrow">Video lectures · YouTube playlist</div><h2>Networking for Hackers 2027</h2>
        <a class="quiet" href="#/lectures">Browse lectures ${arrow}</a></section>
    </div>
    <section class="library" aria-label="Course parts">
    ${parts.map(p=>`<article class="course-card">
      <div class="card-top"><span class="eyebrow">Part ${num(p.id)}</span>${icon(p.icon)}</div>
      <h2>${p.title}</h2>
      <p>${p.list.length} chapters <span>·</span> ${p.count} interactive lessons</p>
      <div class="buttons"><a class="primary" href="${lesson(p.list[0])}" aria-label="Open lessons in Part ${p.id}">Open lessons ${arrow}</a>
      <a class="text-link" href="${partUrl(p)}" aria-label="View chapters in Part ${p.id}">View chapters</a></div>
    </article>`).join('')}
    <article class="course-card practice">
      <div class="card-top"><span class="eyebrow">Practice</span>${icon('M3 4h18v16H3zM7 9l3 3-3 3m6 0h4')}</div>
      <h2>Network labs</h2><p>Two standalone simulators</p>
      <div class="buttons"><a class="quiet" href="#/terminal">Terminal ↗</a><a class="quiet" href="#/wireshark">Wireshark ↗</a></div>
    </article>
    </section>
    <section class="all-chapters" aria-label="All chapters">
      <div class="all-chapters-heading"><div><div class="eyebrow">Complete curriculum</div><h2 tabindex="-1" id="chapter-heading">All ${chapters.length} chapters</h2></div><span class="chapter-total">${sequence.length} lessons</span></div>
      <div class="all-chapters-grid">${chapters.map(c=>`<a class="chapter-tile" href="${lesson(c)}"><span class="eyebrow">Chapter ${c.id}</span><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p><small>${c.screens.length} lessons ${arrow}</small></a>`).join('')}</div>
    </section>`;
  }
  const playlistId='PLITTDLtD8szA';
  let playerApi, activePlayer;
  const titles=new Map(studioLectures);
  function loadPlayerApi() {
    if(window.YT?.Player) return Promise.resolve(window.YT);
    if(!playerApi) playerApi=new Promise((resolve,reject)=>{
      window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
      const script=document.createElement('script');
      script.src='https://www.youtube.com/iframe_api';
      script.onerror=()=>{playerApi=null;reject(new Error('Player unavailable'));};
      document.head.append(script);
    });
    return playerApi;
  }
  function lectureView() {
    return `<section class="heading"><div class="eyebrow">Video lectures / Bitten Tech</div>
      <h1>Networking for Hackers 2027</h1>
      <p>Watch the playlist here or open a lecture on YouTube.</p>
      <aside class="lecture-credit" aria-label="Video creator credit">
        <h2>Shout-out to Bitten Tech</h2>
        <p>Thanks to Bitten Tech for sharing the Networking for Hackers series. If these lectures help you learn, visit their channel and support the original creator.</p>
        <p class="lecture-credit-links"><a class="quiet" href="https://www.youtube.com/channel/UC3PsooDxvFG0aEBe4JVtAbg" target="_blank" rel="noopener noreferrer">Visit Bitten Tech ↗</a>
        <a class="quiet" href="https://www.youtube.com/playlist?list=PLITTDLtD8szA" target="_blank" rel="noopener noreferrer">Original playlist ↗</a></p>
        <p class="lecture-credit-note">These lectures are by Bitten Tech and play through YouTube's official embedded player. Networking Studio does not download or host the video files, or claim ownership of the lectures. Video rights remain with their respective owners. This is an independent project, unaffiliated with and not endorsed by Bitten Tech.</p>
      </aside>
      ${location.protocol==='file:'?'':'<div class="lecture-player"><div id="yt-player"></div></div>'}
      <div class="lecture-status" role="status">Saved lecture list</div>
      <div class="lecture-search"><input type="search" aria-label="Filter video lectures" placeholder="Search lectures, e.g. TCP or DNS"><output></output></div>
    </section><section class="lecture-grid" aria-label="Networking video lectures">
    </section>`;
  }
  function setupLectures() {
    const grid=main.querySelector('.lecture-grid');
    const filter=main.querySelector('.lecture-search input');
    const status=main.querySelector('.lecture-status');
    filter.oninput=()=>{
      const term=filter.value.trim().toLowerCase();
      let hits=0;
      for(const card of grid.children) {
        card.hidden=!card.querySelector('a').textContent.toLowerCase().includes(term);
        if(!card.hidden) hits++;
      }
      main.querySelector('.lecture-search output').textContent=hits?hits+' / '+grid.children.length:'No matches';
    };
    function draw(ids,player) {
      grid.innerHTML=ids.map((id,i)=>`<article><a href="https://www.youtube.com/watch?v=${id}&amp;list=${playlistId}" target="_blank" rel="noopener noreferrer">
        <div class="video-cover"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" loading="lazy" alt=""><span>${icon('M7 4v16l12-8z')}</span></div>
        <div class="eyebrow">Lecture ${num(i+1)} · YouTube ↗</div><h2>${esc(titles.get(id)||'Networking for Hackers #'+(i+1))}</h2></a>
        ${player?'<button class="quiet">Watch here</button>':''}</article>`).join('');
      grid.querySelectorAll('img').forEach(img=>img.onerror=()=>img.hidden=true);
      grid.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
        player.playVideoAt(player.getPlaylist().indexOf(ids[i]));
        player.getIframe().scrollIntoView({block:'center'});
      });
      filter.oninput();
    }
    draw(studioLectures.map(([id])=>id));
    const mount=$('yt-player');
    if(!mount) return;
    status.textContent='Checking YouTube for new lectures…';
    const fallback=()=>{
      if(!grid.isConnected) return;
      status.textContent='Showing saved lectures. Open a title to watch on YouTube.';
      if(mount.isConnected) mount.parentElement.hidden=true;
    };
    const timer=setTimeout(fallback,15000);
    loadPlayerApi().then(YT=>{
      if(!mount.isConnected) return;
      mount.parentElement.hidden=false;
      activePlayer=new YT.Player(mount,{
        width:'100%',height:'100%',playerVars:{listType:'playlist',list:playlistId,playsinline:1},
        events:{onReady:async ({target})=>{
          clearTimeout(timer);
          if(!grid.isConnected) return;
          const ids=[...new Set(target.getPlaylist()||[])].reverse();
          if(!ids.length||ids.some(id=>!/^[\w-]{11}$/.test(id))) return fallback();
          target.getIframe().title='Networking for Hackers playlist';
          draw(ids,target);
          status.textContent=ids.length+' lectures · Updated from YouTube';
          for(const [i,id] of ids.entries()) {
            if(!grid.isConnected) return;
            if(titles.has(id)) continue;
            try {
              const response=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id),{signal:AbortSignal.timeout(6500)});
              if(!response.ok) continue;
              const {title}=await response.json();
              if(!grid.isConnected) return;
              if(typeof title==='string'&&title) {
                titles.set(id,title);
                grid.children[i].querySelector('h2').textContent=title;
                filter.oninput();
              }
            } catch { /* Keep the numbered link when title lookup is unavailable. */ }
          }
        },onError:()=>{
          status.textContent='Playback unavailable here. Open the lecture on YouTube.';
        }}
      });
    }).catch(fallback);
  }
  function aboutView() {
    const external=icon('M5 19 19 5M6 5h13v13');
    return `<article class="profile">
      <header class="profile-intro">
        <figure class="portrait">
          <img src="assets/sahil-jangra.png" alt="Sahil Jangra, also known as Rizzu">
          <figcaption><span>Rizzu</span><span aria-hidden="true">▏▎▌▏▍▎▊▏▍▎▌▏</span></figcaption>
        </figure>
        <div class="bio">
          <div class="eyebrow">About the creator</div>
          <h1>Sahil <span>Jangra</span></h1>
          <div class="handle"><span aria-hidden="true">$ </span>whoami <b>→</b> rizzu</div>
          <p>I’m Sahil, also known as Rizzu. I’m an NVIDIA 6G Developer and a Google Student Ambassador. My work brings together wireless networking, cybersecurity and hands-on learning.</p>
          <p>I built Networking Studio to make it easier to see what happens between devices. In the first lab, you can unplug the internet cable, leave Wi-Fi on and discover which devices can still talk to each other.</p>
          <nav class="contacts" aria-label="Contact Sahil">
            <a class="primary" href="https://www.linkedin.com/in/-sahil-jangra/" target="_blank" rel="noopener noreferrer">LinkedIn ${external}</a>
            <a class="quiet" href="https://github.com/isahilkhati" target="_blank" rel="noopener noreferrer">GitHub ${external}</a>
            <a class="email" href="mailto:urxsahil@gmail.com">${icon('M2 5h20v14H2zM2 6l10 8L22 6')}urxsahil@gmail.com</a>
          </nav>
        </div>
      </header>
      <section class="milestones">
        <h2>Roles &amp; achievements</h2>
        <ul>
          <li>${icon('M12 14v8M8 22h8M8 10a5 5 0 0 1 8 0M4 7a10 10 0 0 1 16 0M11 14a1 1 0 1 0 2 0 1 1 0 1 0-2 0')}<span>NVIDIA 6G Developer</span></li>
          <li>${icon('M2 9l10-5 10 5-10 5zM6 12v5q6 5 12 0v-5M22 9v7')}<span>Google Student Ambassador</span></li>
          <li>${icon('M6 4h12v5a6 6 0 0 1-12 0ZM6 6H2q0 6 5 6M18 6h4q0 6-5 6M12 15v5m-5 1h10')}<span>2× Hackathon Winner</span></li>
          <li>${icon('M8 14 5 22l7-3 7 3-3-8M5 9a7 7 0 1 0 14 0 7 7 0 1 0-14 0M9 9l2 2 4-4')}<span>Atomic Hack India 2026 <strong>National Winner</strong></span></li>
        </ul>
      </section>
      <a class="quiet" href="${sequence[0]}">Try the home network lab ${arrow}</a>
    </article>`;
  }
  function partView(p) {
    return `<section class="heading"><div class="eyebrow">Part ${num(p.id)} / ${p.count} lessons</div>
    <h1>${p.title}</h1><p>${p.desc}</p></section>
    <section class="chapter-list">${p.list.map(c=>`<a href="${lesson(c)}">
      <span class="eyebrow">Chapter ${c.id}</span><div><h2>${esc(c.title)}</h2><p>${esc(c.desc)}</p></div>
      <small>${c.screens.length} lessons</small>${arrow}</a>`).join('')}</section>
    ${p.id<parts.length?`<a class="quiet next-part" href="${partUrl(parts[p.id])}">Part ${p.id+1} · ${parts[p.id].title} ${arrow}</a>`:''}`;
  }

  // Preserve the chapter-specific Hinglish examples and original simulator bindings.
  const content = {
    getThreeCards: function(chId) {
      const num = parseInt(chId, 10);
      // Custom tailored cards per chapter
      if (num === 1) {
        return {
          familiar: "Aap apne phone me YouTube ya Instagram open karte ho. Phone Wi-Fi se ghar ke router tak data bhejta hai.",
          foundation: "Chahe phone ho, smart TV ya bank server — sabhi ek hi fundamental communication model (IP addresses, Packets, Protocols) use karte hain.",
          security: "Agar aapke Wi-Fi pe koi anjaan laptop connected hai, toh kya vo aapka data dekh sakta hai? (Sniffing, ARP Poisoning, Cleartext protocols!)."
        };
      } else if (num === 2) {
        return {
          familiar: "WhatsApp pe kisi ek dost ko message bhejna (Unicast), group me message dalna (Multicast), ya TV radio broadcast sunna (Broadcast).",
          foundation: "Network hardware packets ko target IP aur MAC ke hisab se route karta hai ki packet ek device ko jana hai ya pure subnet ko.",
          security: "Attackers broadcast storms aur rogue broadcast responses (jaise LLMNR poisoning) se pure network ke Windows credentials capture kar lete hain."
        };
      } else if (num === 3) {
        return {
          familiar: "Office me saare computers ek central switch se star pattern me jude hote hain. Agar ek cable cut ho jaye, toh baki computers chalte rehte hain.",
          foundation: "Topologies decide karti hain ki data cables ke physical layout me failure aane par traffic kaise reroute hoga (Mesh vs Star vs Bus).",
          security: "Single Point of Failure (SPOF) dhoondh kar attackers targeted DoS attack karte hain ya physical tap lagakar traffic intercept karte hain."
        };
      } else if (num === 4) {
        return {
          familiar: "Cat6 copper cable ko laptop me plug karna, ya fiber optic cable se high-speed internet aana.",
          foundation: "Hubs har port par data repeat karte hain (dumb), Switches MAC address seekh kar unicast bhejte hain, Routers IP inspect karke subnet route karte hain.",
          security: "Hub par Wireshark lagane se sabka data dikhta hai. Managed switch par Port Security enable karke MAC flooding roki ja sakti hai."
        };
      } else if (num === 6) {
        return {
          familiar: "Browser mein website kholo. DNS se IP milta hai, phir browser server se connection banata hai.",
          foundation: "Application data banati hai, transport process tak pahunchata hai, IP network ka raasta chunta hai aur link layer agle hop tak frame bhejti hai.",
          security: "Agar IP aur port sahi hain, toh bhi browser server ka certificate kyun check karta hai?"
        };
      } else if (num === 5) {
        return {
          familiar: "Post office se letter bhejna: pehle message likha, fir envelope me dala, fir address stamp lagaya. Destination par ek-ek envelope khula.",
          foundation: "OSI 7 Layers me data Layer 7 se L1 tak headers me wrap (Encapsulate) hota hai, aur destination par unwrap (Decapsulate) hota hai.",
          security: "Hackers alag-alag layers par attack karte hain: L2 ARP spoofing, L3 IP spoofing, L4 SYN flood, aur L7 SQL injection!"
        };
      } else if (num === 7) {
        return {
          familiar: "Office me computer ko printer ka IP pata hota hai, par switch frame deliver karne ke liye hardware MAC address mangta hai (ARP Request).",
          foundation: "Address Resolution Protocol (ARP) IP ko 48-bit MAC address me translate karta hai aur local ARP cache table me store karta hai.",
          security: "ARP unauthenticated hota hai! Attacker fake ARP reply bhej kar gateway ka MAC apna bata deta hai (ARP Poisoning / MITM Attack)."
        };
      } else if (num === 8) {
        return {
          familiar: "Duniya ke har ghar ka postal pin code aur address hota hai, waise hi har device ka 32-bit IPv4 address hota hai (e.g. 192.168.1.1).",
          foundation: "Computers IP ko 32 binary bits (0 aur 1) ke roop me process karte hain. RFC 1918 private ranges (10.x, 172.16.x, 192.168.x) internet par route nahi hote.",
          security: "Cloud me instance metadata IP (169.254.169.254) par query bhej kar hackers SSRF vulnerability se AWS IAM credentials chura lete hain."
        };
      } else if (num === 9) {
        return {
          familiar: "Ek building me 4 departments (Finance, HR, IT, Guest) ke liye alag-alag Wi-Fi aur IP ranges banana.",
          foundation: "CIDR notation (/24, /26) network bits aur host bits ko divide karta hai. Bitwise ANDing se computer check karta hai destination local hai ya gateway jayega.",
          security: "Security zoning: DMZ aur Database ko alag subnets me rakh kar firewall ACLs se isolate kiya jata hai taaki web server hack hone par DB bachi rahe."
        };
      } else if (num === 10) {
        return {
          familiar: "Jab aap terminal me ping google.com karte ho, toh packet har router se cross hota hai aur time in milliseconds dikhata hai.",
          foundation: "IPv4 header me TTL (Time To Live) field har router par 1 se ghat-ti hai. TTL = 0 hone par router packet drop karke ICMP error bhejta hai (Traceroute!).",
          security: "Malware firewalls ko bypass karne ke liye ICMP tunneling use karta hai ya IP fragmentation offset manipulation se IDS signatures ko evade karta hai."
        };
      } else if (num === 11) {
        return {
          familiar: "Ghar me 5 phones aur 2 laptops connected hain, par sabhi internet par ek hi public broadband IP se browse karte hain (PAT/NAT).",
          foundation: "Router NAT state table me har internal device ke session ke liye unique source port number map karta hai. DHCP se automatic IP milti hai (DORA).",
          security: "Rogue DHCP Server attack: Attacker network me fake DHCP server chala kar sabhi clients ko apna IP gateway de deta hai!"
        };
      } else if (num === 12 || num === 13) {
        return {
          familiar: "Aapke laptop me ek hi waqt me Chrome (web), Zoom call (voice), aur Spotify bina kisi gadbad ke aapas me alag chalte hain.",
          foundation: "Port numbers (0 to 65535) operating system ko batate hain ki packet kis app ka hai. TCP 3-way handshake (SYN, SYN-ACK, ACK) se reliable connection banta hai.",
          security: "SYN Flood Attack: Attacker hazaron fake SYN packets bhej kar server ke backlog queue ko full kar deta hai, jise SYN Cookies se defend kiya jata hai."
        };
      } else if (num === 14) {
        return {
          familiar: "Online multiplayer game ya live video call me 1 packet late ho jaye toh drop kar dena behtar hai (UDP), par bank login me exact delivery chahiye (TCP).",
          foundation: "UDP connectionless aur lightweight (8-byte header) hota hai jisme zero handshake hota hai. TCP stateful aur ordered byte stream deta hai.",
          security: "UDP stateless hone ke karan source IP spoof karna aasan hota hai, jisse attacker DNS/NTP servers ko 500 Gbps amplification DDoS weapon bana lete hain."
        };
      } else if (num === 15) {
        return {
          familiar: "Browser me bank website kholne par green lock icon (HTTPS) dikhta hai.",
          foundation: "TLS 1.3 Ephemeral Diffie-Hellman (ECDHE) se client aur server dono secret symmetric key calculate karte hain bina key ko wire par bheje.",
          security: "SSLstrip attack: Attacker HTTPS ko unencrypted HTTP me downgrade kar deta hai. Defense: HSTS (HTTP Strict Transport Security) header."
        };
      } else if (num === 16) {
        return {
          familiar: "Aapko Google ka IP yaad rakhne ki zaroorat nahi hoti; aap sirf `google.com` likhte ho aur DNS usse IP me convert karta hai.",
          foundation: "Hierarchical DNS resolution: Client -> Recursive Resolver -> Root Server (.) -> TLD (.com) -> Authoritative Name Server.",
          security: "Kaminsky DNS Cache Poisoning: Attacker resolver me fake IP inject karta hai. Ya DNS queries me base64 data daal kar covert data exfiltrate karta hai."
        };
      } else if (num === 17 || num === 18) {
        return {
          familiar: "Website par username/password daal kar login button click karna, aur agle page par login bane rehna.",
          foundation: "HTTP stateless hai, isliye server `Set-Cookie: session_id=...` bhejta hai jo browser har request me saath jod kar bhejta hai.",
          security: "HttpOnly flag na hone par Cross-Site Scripting (XSS) se hacker aapka session cookie chura kar direct account me login kar sakta hai bina password ke!"
        };
      } else if (num === 19) {
        return {
          familiar: "Office me email aana jisme sender name 'CEO' likha hai, par andar hacker ki phishing link hai.",
          foundation: "SMTP me sender address easily forge ho jata hai. Isliye SPF (IP verification), DKIM (Cryptographic signature), aur DMARC (Policy reject) use hote hain.",
          security: "Agar domain ka DMARC `p=reject` na ho, toh koi bhi hacker us company ke official email ID se direct inbox phishing mail bhej sakta hai."
        };
      } else if (num === 20) {
        return {
          familiar: "Ghar baithe cloud server par command chalana ya secure file transfer karna (SSH / SFTP).",
          foundation: "Telnet aur FTP passwords ko plain text me bhejte hain; SSH public key cryptography se port 22 par encrypted channel banata hai aur port forwarding support karta hai.",
          security: "Port 3389 (RDP) ko public internet par open chhodne par BlueKeep exploit ya brute force se ransomware install ho jata hai."
        };
      } else if (num === 21 || num === 22) {
        return {
          familiar: "Company ke internal network me enter hone ke liye pehle corporate VPN connect karna aur MFA verify karna.",
          foundation: "Next-Gen Firewalls (NGFW) sirf port nahi balki application payload (App-ID) check karte hain. IDS alert karta hai aur IPS inline block karta hai.",
          security: "Honeypots: Decoy vulnerable servers jinki koi legitimate business use nahi hoti; unhe touch karte hi SOC team ko hacker hone ka 100% sure alert jata hai."
        };
      } else {
        return {
          familiar: "Computer par chal rahe saare software ke network packets ko wire se live capture karke padhna (Wireshark).",
          foundation: "Wireshark packet ke 3 panes dikhata hai: Packet List, Layer Details Tree, aur Hex Dump bytes. Follow TCP Stream se pura conversation padha jata hai.",
          security: "Digital Forensics me raw PCAP packet captures hi ultimate legal ground truth hote hain jise hacker endpoint se delete nahi kar sakta."
        };
      }
    },
    mountChapterSimulator: function(chId, mount, index) {
      if (!mount) return;
      const num = parseInt(chId, 10);
      if (num === 1) {
        // Chapter 1: Home Network Lab & Port/Bandwidth Experimenter (Images 1, 2, 3)
        if (window.InteractiveNetworkLab) {
          window.InteractiveNetworkLab.render(mount);
        }
      } else if (num === 2) {
        // Chapter 2: Addressing Modes (Unicast, Broadcast, Multicast, Anycast)
        window.ChapterSimulators.renderAddressingModes(mount);
      } else if (num === 3) {
        // Chapter 3: Topologies Sandbox
        window.ChapterSimulators.renderTopologiesSandbox(mount);
      } else if (num === 4) {
        // Chapter 4: How connection reaches your home (Fibre OLT, Splitter, ONT, Router - Image 4)
        window.ChapterSimulators.renderConnectionToHomeLab(mount);
      } else if (num === 5) {
        // Chapter 5: 7-Layer OSI Encapsulation & Decapsulation Engine
        window.ChapterSimulators.renderEncapsulationEngine(mount);
      } else if (num === 6) {
        window.TcpIpLab.mount(mount,index);
      } else if (num === 7) {
        // Chapter 7: L1 & L2 Wire, ARP Poisoning & Dynamic ARP Inspection
        window.ArpSimulator.render(mount);
      } else if (num === 8) {
        // Chapter 8: 32-Bit IPv4 Binary Converter & Classes
        window.ChapterSimulators.renderIpBinaryConverter(mount);
      } else if (num === 9) {
        // Chapter 9: 32-Bit CIDR Subnet Calculator & Bit Matrix
        window.SubnetCalculator.render(mount);
      } else if (num === 10) {
        // Chapter 10: IPv4 Header Dissector & Traceroute TTL
        window.ChapterSimulators.renderHeaderDissector(mount);
      } else if (num === 11) {
        // Chapter 11: NAT, PAT & DHCP DORA Translation
        window.ChapterSimulators.renderNatDhcpLab(mount);
      } else if (num === 12 || num === 13) {
        // Chapter 12 & 13: TCP 3-Way Handshake & SYN Flood
        window.TcpHandshakeSimulator.render(mount);
      } else if (num === 14) {
        // Chapter 14: TCP vs UDP Reliability & Packet Loss
        window.ChapterSimulators.renderTcpUdpLab(mount);
      } else if (num === 15) {
        // Chapter 15: TLS 1.3 Cryptographic Handshake & PFS
        window.ChapterSimulators.renderTlsHandshake(mount);
      } else if (num === 16) {
        // Chapter 16: Hierarchical DNS Resolution & Tunneling
        window.DnsSimulator.render(mount);
      } else if (num === 17 || num === 18) {
        // Chapter 17 & 18: HTTP Headers & Cookie Security Lab
        window.ChapterSimulators.renderHttpCookieLab(mount);
      } else if (num === 19) {
        // Chapter 19: Email Security, SPF, DKIM & DMARC Defense
        window.ChapterSimulators.renderEmailSecurityLab(mount);
      } else if (num === 20) {
        // Chapter 20: Secure Remote Access (SSH vs Telnet Wire Sniffer)
        window.ChapterSimulators.renderRemoteAccessLab(mount);
      } else if (num === 21 || num === 22) {
        // Chapter 21 & 22: Next-Gen Firewall, IDS & IPS Network Defense
        window.ChapterSimulators.renderFirewallDefenseLab(mount);
      } else if (num === 23) {
        // Chapter 23: Wireshark 3-Pane Dissector
        window.WiresharkSimulator.render(mount);
      } else {
        // Fallback
        window.ChapterSimulators.renderDeviceWorkingLab(mount);
      }
    },
  };

  // Keep the original free-form simulators available next to related exercises.
  const practice = {
    '07.3':'ARP network', '08.1':'IPv4 converter', '09.2':'Subnet calculator',
    '10.1':'IPv4 header', '11.1':'NAT and DHCP', '13.1':'TCP handshake',
    '14.2':'Transport comparison', '15.3':'TLS handshake', '16.1':'DNS resolver',
    '17.1':'HTTP headers', '18.2':'Cookie settings', '19.5':'Mail authentication',
    '20.1':'Remote console', '22.2':'Firewall and IDS', '23.1':'Wireshark simulator'
  };
  function lessonView({part,ch,index,screen:s}) {
    const extra=practice[ch.id+'.'+(index+1)];
    const cards=content.getThreeCards(ch.id);
    const step=sequence.indexOf(current);
    const next=routes.get(sequence[step+1]);
    const q=s.quiz;
    return `<section class="heading">
      <a class="eyebrow" href="${partUrl(part)}">${part.title} / Chapter ${ch.id}</a>
      <h1>${esc(ch.title)}</h1><p>${esc(ch.desc)}</p>
    </section>
    <article class="lesson">
      <header><label for="lesson-picker" aria-live="polite"><strong>Lesson ${index+1}</strong><span>of ${ch.screens.length}</span></label>
        <select id="lesson-picker">${ch.screens.map((s,i)=>`<option value="${lesson(ch,i)}" ${i===index?'selected':''}>${i+1}. ${esc(s.title)}</option>`).join('')}</select>
      </header>
      <div class="reading">
        <div class="lesson-title"><div class="eyebrow">The idea</div><h2>${esc(s.title)}</h2>
          <p>${rich(s.summary)}</p></div>
        <details class="experiment" ${part.id!==1||ch.id==='06'||index===0?'open':''}>
          <summary>${part.id===1&&ch.id!=='06'?'Interactive chapter lab':'Interactive lesson lab'}</summary>
          <div id="lesson-interactive-lab-mount"></div>
          ${extra?`<details class="practice-lab"><summary>Extra practice · ${extra}</summary><div class="practice-mount"></div></details>`:''}
        </details>
        <section class="examples">${[['Everyday example',cards.familiar],['How it works',cards.foundation],['Security question',cards.security]].map(([title,body])=>`<div><h3>${title}</h3><p lang="hi-Latn">${rich(body)}</p></div>`).join('')}</section>
        <section class="concept"><h3>Inside the network</h3><p>${rich(s.concept)}</p></section>
        <section class="lenses">
          <div><h3>Red team perspective</h3><p>${rich(s.cyberLens.offensive)}</p></div>
          <div><h3>Blue team perspective</h3><p>${rich(s.cyberLens.defensive)}</p></div>
        </section>
        <section class="takeaways"><h3>Key takeaways</h3><ul>${s.keyPoints.map(pt=>`<li>${rich(pt)}</li>`).join('')}</ul></section>
        <section class="quiz"><div class="eyebrow">Knowledge check</div>
          <h3>${rich(q.question)}</h3>
          <div id="studio-quiz-options">${q.options.map((o,i)=>`<button class="quiz-option-btn"><b>${String.fromCharCode(65+i)}</b>${esc(o)}</button>`).join('')}</div>
          <div role="status" id="feedback"></div>
        </section>
      </div>
      <footer class="lesson-controls">
        ${step?`<a class="quiet" id="btn-screen-prev" href="${sequence[step-1]}">← Previous</a>`:`<a class="quiet" href="${partUrl(part)}">← Chapters</a>`}
        <span>Lesson ${index+1} / ${ch.screens.length}<small> · Course ${step+1} / ${sequence.length}</small></span>
        <a class="primary" id="btn-screen-next" href="${sequence[step+1]||'#/wireshark'}">${!next?'Wireshark lab':next.ch===ch?'Next lesson':'Next chapter'} ${arrow}</a>
      </footer>
    </article>`;
  }

  function setupLesson() {
    const {ch,index,screen}=route;
    save('last',current);
    $('lesson-picker').onchange=e=>location.hash=e.target.value;
    const details=main.querySelector('.experiment');
    const mount=$('lesson-interactive-lab-mount');
    function loadLab(details,mount,lessonSpecific) {
      if(!details.open || mount.hasChildNodes() || !mount.isConnected) return;
      if(lessonSpecific) window.LessonLabs.mount(mount,ch.id,index);
      else content.mountChapterSimulator(ch.id,mount,index);
      // Keep the native SVG interactive and pan only its viewport on narrow screens.
      for(const diagram of mount.querySelectorAll('.lab-diagram-card > svg, #topo-svg-mount')) {
        const scroller=document.createElement('div');
        scroller.className='diagram-scroll';
        scroller.tabIndex=0;
        scroller.setAttribute('aria-label','Network diagram');
        diagram.before(scroller);
        scroller.append(diagram);
      }
      motion();
    }
    details.ontoggle=()=>loadLab(details,mount,route.part.id!==1);
    details.ontoggle();
    const extra=details.querySelector('.practice-lab');
    if(extra) extra.ontoggle=()=>loadLab(extra,extra.querySelector('.practice-mount'),false);
    const buttons=Array.from($('studio-quiz-options').children);
    const q=screen.quiz;
    buttons.forEach((button,i)=>button.onclick=()=>{
      const correct=i===q.answer;
      buttons.forEach(b=>b.disabled=true);
      if(!correct) button.classList.add('wrong');
      buttons[q.answer].classList.add('correct');
      const feedback=$('feedback');
      feedback.innerHTML=`<h3>${correct?'Correct!':'The correct answer is '+String.fromCharCode(65+q.answer)+'.'}</h3>
        <p>${rich(q.explanation)}</p><button class="quiet" id="retry">Try again</button>`;
      $('retry').onclick=()=>{
        buttons.forEach(b=>{ b.disabled=false; b.classList.remove('correct','wrong'); });
        feedback.replaceChildren();
        buttons[0].focus();
      };
      feedback.scrollIntoView({block:'nearest'});
    });
  }

  function render() {
    activePlayer?.destroy();
    activePlayer=null;
    window.LessonLabs.dispose();
    window.TcpIpLab.dispose();
    for (const movement of PacketEngine.activePackets) movement.cancel();
    PacketEngine.activePackets.clear();
    current=routes.has(location.hash)?location.hash:'#/';
    route=routes.get(current);
    const {view,part,ch,index,name}=route;
    search.value='';
    menu(false);
    sidebar();
    document.title=view==='overview'?'Networking Studio – Free Interactive Networking Labs | Dev. Sahil':name+' · Networking Studio';
    $('topbar-headline').innerHTML=`<a href="#/">Course overview</a>`+
      (ch?`<a href="${partUrl(part)}">Part ${part.id}</a><span>Chapter ${ch.id}</span><span class="topbar-lesson">Lesson ${index+1} / ${ch.screens.length}</span>`:
       view==='overview'?'':`<span>${part?'Part '+part.id:name}</span>`);
    if(view==='overview' && focus) focusView(false);
    $('btn-focus-mode').hidden=view==='overview';
    let page;
    if(view==='overview') page=overview();
    else if(view==='lectures') page=lectureView();
    else if(view==='about') page=aboutView();
    else if(view==='part') page=partView(part);
    else if(view==='chapter') page=lessonView(route);
    else page=`<section class="heading"><div class="eyebrow">Practice / Simulation</div><h1>${name}</h1>
      <p>${view==='terminal'?'Choose a command or type help in the simulated terminal.':'Choose a sample capture, then select a packet to inspect its layers and bytes.'}</p></section><div id="tool-mount"></div>`;
    main.innerHTML=`<div class="page">${page}<footer class="page-end"><a href="#/about">About Sahil / Rizzu</a>
      ${view==='overview'&&location.protocol!=='file:'?'<a href="bitten-tech-networking-studio-alternative.html">Compare labs &amp; editions</a>':''}
      <button id="shortcuts">Keyboard shortcuts</button></footer></div>`;
    $('shortcuts').onclick=guide;
    if(view==='lectures') setupLectures();
    if(view==='overview') $('browse-all').onclick=()=>{
      $('chapter-heading').focus({preventScroll:true});
      main.querySelector('.all-chapters').scrollIntoView({behavior:PacketEngine.isPaused?'instant':'smooth'});
    };
    if(view==='chapter') setupLesson();
    if(view==='terminal') TerminalSimulator.render($('tool-mount'));
    if(view==='wireshark') WiresharkSimulator.render($('tool-mount'));
    motion();
    main.scrollTop=0;
    main.focus({preventScroll:true});
  }

  function guide() { point(false); $('guide').showModal(); }
  function toggleFocus() {
    focusView(!focus);
    $('btn-focus-mode').hidden=route.view==='overview'&&!focus;
  }
  function clearSearch() { search.value=''; sidebar(); }
  function hideMenu() { menu(false); main.focus({preventScroll:true}); }
  function openMenu() { menu(true); $('close-menu').focus(); }
  $('btn-toggle-sidebar').onclick=()=>mobile.matches?openMenu():toggleFocus();
  $('scrim').onclick=$('close-menu').onclick=hideMenu;
  $('btn-focus-mode').onclick=toggleFocus;
  $('btn-recording-guide').onclick=guide;
  $('btn-pause-motion').onclick=()=>{ save('paused',PacketEngine.togglePause()); motion(); };
  $('btn-laser').onclick=()=>point(!laser);
  $('part-picker').innerHTML='<option value="#/">All parts</option>'+parts.map(p=>`<option value="${partUrl(p)}">Part ${p.id} · ${p.title}</option>`).join('');
  $('part-picker').onchange=e=>location.hash=e.target.value;
  search.oninput=sidebar;
  search.onkeydown=e=>{
    if(e.key==='Enter') $('sidebar-scroll-list').querySelector('a')?.click();
    if(e.key==='ArrowDown') { e.preventDefault(); $('sidebar-scroll-list').querySelector('a')?.focus(); }
  };
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a&&a.hash===current) {e.preventDefault();clearSearch();hideMenu();main.scrollTop=0;}
  });
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||$('guide').open) return;
    const stream=$('ws-stream-modal');
    if(stream?.classList.contains('active')) {
      if(e.key==='Escape') $('ws-modal-close').click();
      return;
    }
    if(e.key==='Escape') {
      if(search.value) clearSearch();
      else if(app.classList.contains('menu-open')) hideMenu();
      else if(laser) point(false);
      else if(focus) toggleFocus();
      else e.target.blur();
      return;
    }
    if(e.target.matches('input,textarea,select,[contenteditable]')) return;
    if(app.classList.contains('menu-open') && e.key.toLowerCase()==='f') return;
    switch(e.key.toLowerCase()) {
      case '/':
        e.preventDefault();
        if(focus) toggleFocus();
        if(mobile.matches) menu(true);
        search.focus();search.select();break;
      case '?': guide();break;
      case 'p': if(!e.repeat) point(!laser);break;
      case 'f': toggleFocus();break;
      case 'arrowleft':
      case 'arrowright': {
        if(!route.ch || app.classList.contains('menu-open') || e.target.closest('.diagram-scroll')) return;
        const path=sequence[sequence.indexOf(current)+(e.key==='ArrowRight'?1:-1)];
        if(path) { e.preventDefault(); location.hash=path; }
      }
    }
  });
  mobile.addEventListener('change',()=>focusView(false));
  window.addEventListener('hashchange',render);
  const paused=read('paused');
  if(paused==='true'||(paused===null&&matchMedia('(prefers-reduced-motion: reduce)').matches)) PacketEngine.togglePause();
  render();
})();
