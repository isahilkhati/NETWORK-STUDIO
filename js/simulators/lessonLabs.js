(() => {
  'use strict';
  // Each model is a pure function of its controls. All examples stay in this tab.
  const labs = new Map();
  const lab = (id,title,goal,controls,run) => labs.set(id,{title,goal,controls,run});
  const result = (done,scene,headline,note) => ({done,scene,headline,note});
  const range = (min,max,start,step=1,unit='') => ({min,max,start,step,unit});
  const onOff = ['Off','On'];
  const bits = n => n.toString(2).padStart(8,'0');
  const hex = n => n.toString(16).padStart(2,'0').toUpperCase();
  const bytes = text => Array.from(text,c=>hex(c.charCodeAt(0))).join(' ');
  const strip = (fields,selected=-1) => `<div class="bench-strip">${fields.map(([key,value],i)=>`<div class="${i===selected?'lit':''}"><small>${key}</small><b>${value}</b></div>`).join('')}</div>`;
  const table = (head,rows,selected=-1) => `<table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr class="${i===selected?'lit':''}">${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const terminal = (...lines) => `<pre>${lines.join('\n')}</pre>`;
  const meter = (name,n,max,unit='') => `<div class="bench-meter"><span>${name}</span><b>${n}${unit} / ${max}${unit}</b><i><em style="width:${Math.min(100,100*n/max)}%"></em></i></div>`;
  const icons = {
    host:'M3 4h18v12H3zM12 16v4m-6 0h12',
    gate:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
    router:'M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4M12 3v18m-3-15 3-3 3 3M9 18l3 3 3-3',
    server:'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h2M6 17.5h2'
  };
  const path = (labels,last=labels.length-1,blocked=false) => `<div class="bench-path">${labels.map((label,i)=>{
    const icon=i===0?'host':i===labels.length-1?'server':/filter|gate|guard|policy|check|firewall|trust|verify|auth/i.test(label)?'gate':'router';
    return `<div class="${i>last?'dim':i===last&&blocked?'stop':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[icon]}"/></svg>${label}</div>`;
  }).join('')}</div>`;
  const ladder = (left,right,rows,last) => `<div class="bench-ladder"><b>${left}</b><b>${right}</b>${rows.map(([dir,label],i)=>`<div class="${i>last?'dim':i===last?'lit':''}">${dir<0?'◀ ':''}${label}${dir>0?' ▶':''}</div>`).join('')}</div>`;
  const binary = (n,prefix=0) => `<div class="bench-bits">${bits(n).split('').map((v,i)=>`<span class="${i<prefix?'lit':''}">${v}<small>${128>>i}</small></span>`).join('')}</div>`;
  const stages = (...names) => ({steps:names});
  // A diagram can edit a control without creating a second source of truth.
  const pick = (field,value,text,active) => `<button type="button" data-pick="${field}" data-value="${value}" aria-pressed="${!!active}">${text}</button>`;
  const octet = n => `<div class="bench-bits">${bits(n).split('').map((bit,i)=>{
    const weight=128>>i;
    return pick(0,n^weight,`${bit}<small>${weight}</small>`,bit==='1');
  }).join('')}</div>`;
  const slots = (count,kind) => `<div class="bench-slots">${Array.from({length:count},(_,i)=>`<i class="${kind(i)}"></i>`).join('')}</div>`;
  const inspect = (head,rows,selected,field) => table(head,rows.map(([first,...rest],i)=>
    [pick(field,i,first,i===selected),...rest]),selected);
  function mount(root,chapter,index) {
    const id=Number(chapter)+'.'+(index+1);
    const {title,goal,controls,run}=labs.get(id);
    const fields=Object.entries(controls);
    const initial=fields.map(([,spec])=>spec.start??0);
    const state=initial.slice();
    root.innerHTML=`<section class="bench" aria-label="${title}">
      <div class="bench-title"><div><small>Lab ${id} &nbsp; / &nbsp; Simulation</small><h3>${title}</h3></div><button type="button" data-reset>↺ Reset</button></div>
      <div class="bench-goal">${goal}</div>
      <div class="bench-inputs">${fields.map(([label,s],i)=>{
        const key=`bench-${i}`;
        if(Array.isArray(s)&&s.length===2&&s.join('').length<=14) {
          return `<div data-field="${i}" role="group" aria-label="${label}"><span>${label}</span>
            <div class="bench-pair">${s.map((name,j)=>`<button type="button" data-choice="${j}">${name}</button>`).join('')}</div></div>`;
        }
        const input=s.steps?`<div class="bench-steps"><button type="button" aria-label="Previous step" data-step="-1">←</button><output></output><button type="button" aria-label="Next step" data-step="1">→</button></div>`:
          Array.isArray(s)?`<select id="${key}">${s.map((v,j)=>`<option value="${j}">${v}</option>`).join('')}</select>`:
          `<output></output><input id="${key}" type="range" min="${s.min}" max="${s.max}" step="${s.step}">`;
        return `<div data-field="${i}">${s.steps?`<span>${label}</span>`:`<label for="${key}">${label}</label>`}${input}</div>`;
      }).join('')}</div>
      <div class="bench-scene"></div>
      <div class="bench-verdict" role="status"></div></section>`;
    const panel=root.firstElementChild;
    const nodes=[...panel.querySelectorAll('[data-field]')];
    const sceneBox=panel.querySelector('.bench-scene');
    sceneBox.onclick=e=>{
      const button=e.target.closest('button[data-pick]')||e.target.closest('tr')?.querySelector('[data-pick]');
      if(!button) return;
      const position=[...sceneBox.querySelectorAll('button')].indexOf(button);
      state[Number(button.dataset.pick)]=Number(button.dataset.value);
      update();
      sceneBox.querySelectorAll('button')[position]?.focus({preventScroll:true});
    };
    function update() {
      fields.forEach(([,spec],i)=>{
        const node=nodes[i], value=state[i];
        if(node.querySelector('.bench-pair')) {
          node.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===value));
        } else if(spec.steps) {
          node.querySelector('output').textContent=`${value+1}. ${spec.steps[value]}`;
          node.querySelectorAll('button').forEach(b=>b.disabled=value+Number(b.dataset.step)<0||value+Number(b.dataset.step)>=spec.steps.length);
        } else {
          node.querySelector('input,select').value=value;
          if(spec.unit!==undefined) node.querySelector('output').textContent=value+spec.unit;
        }
      });
      const {done,scene,headline,note}=run(...state);
      sceneBox.innerHTML=scene;
      const verdict=panel.querySelector('.bench-verdict');
      verdict.classList.toggle('solved',!!done);
      verdict.innerHTML=`<small>${done?'✓ Goal met':'Observation'}</small><b>${headline}</b><div>${note}</div>`;
    }
    nodes.forEach((node,i)=>{
      node.oninput=e=>{state[i]=Number(e.target.value);update()};
      node.querySelectorAll('button').forEach(b=>b.onclick=()=>{
        state[i]=b.hasAttribute('data-choice')?Number(b.dataset.choice):state[i]+Number(b.dataset.step);
        update();
      });
    });
    panel.querySelector('[data-reset]').onclick=()=>{state.splice(0,state.length,...initial);update()};
    update();
  }
  window.LessonLabs={mount};


  // 07 · Ethernet and switch policy
  lab('7.1','MAC identity decoder','Build a locally administered unicast address.',{'Address owner':['Vendor','Local'],'Delivery':['Group','Individual']},(l,u)=>{
    const n=0x40+2*l+1-u;
    return result(l&&u,binary(n)+terminal(`${hex(n)}:72:19:03:AF:08`)+strip([['U/L',l],['I/G',1-u],['Scope',l?'Local':'Universal']]),`First octet 0x${hex(n)}`,'Read the two low bits on the right. Bit 1 selects local administration. Bit 0 selects group delivery.');
  });
  lab('7.2','Ethernet frame builder','Build the smallest untagged frame that needs no padding.',{'Payload':range(1,100,24,1,' B'),'Protocol':['IPv4','ARP','IPv6']},(n,p)=>{
    const pad=Math.max(0,46-n);
    return result(n===46,strip([['Dst + Src','12 B'],['Type',['0800','0806','86DD'][p]],['Data',n+' B'],['Pad',pad+' B'],['FCS','4 B']],pad?3:2)+meter('Payload area',n,n+pad,' B'),`${18+n+pad} bytes on Ethernet`,'The 64-byte minimum includes the header and FCS. Preamble and start delimiter sit outside that count.');
  });
  lab('7.3','ARP exchange','Step through a cache miss until the sender can use unicast.',{'Exchange':stages('Lookup','Request','Reply','Send')},i=>result(i===3,ladder('Host .8','Peer .9',[[0,'Cache lookup'],[1,'Who has .9? · broadcast'],[-1,'.9 is at 02:00:00:00:00:09'],[1,'IPv4 frame · unicast']],i)+terminal(`ARP  10.0.0.9   ${i<2?'incomplete':'02:00:00:00:00:09'}`),['No entry','All peers hear the request','Mapping learned','Frame delivered'][i],'The IP destination stays fixed. The reply supplies the destination MAC for this LAN.'));
  lab('7.4','ARP binding inspector','Reject a conflicting gateway claim using the switch binding table.',{'Observed MAC':['Ends in 01','Ends in 92'],'Inspection':onOff},(bad,d)=>{
    const drop=bad&&d;
    return result(drop,table(['Source','IP','MAC suffix'],[['Trusted binding','10.0.0.1','01'],['ARP claim','10.0.0.1',bad?'92':'01']],1)+path(['Port 4','DAI check','LAN'],drop?1:2,drop),drop?'Claim discarded':bad?'Conflict forwarded':'Valid mapping','Dynamic ARP Inspection checks untrusted ports against known bindings. This gateway has a static binding.');
  });
  lab('7.5','Switch memory budget','Learn exactly four of eight new addresses and reject the rest at the port.',{'New sources':range(1,12,8),'Per-port cap':['Unlimited','8','4','2']},(n,c)=>{
    const accepted=Math.min(n,[n,8,4,2][c]),lost=Math.max(0,accepted-4);
    return result(n===8&&accepted===4,meter('CAM slots',Math.min(16,12+accepted),16)+strip([['Learned',Math.min(4,accepted)],['Port rejects',n-accepted],['No space',lost]]),lost?'New entries cannot fit':'Table within capacity','Reserve all four free slots for this port. Unknown unicasts may be flooded within the VLAN when the switch cannot learn a destination.');
  });
  lab('7.6','VLAN path planner','Carry staff VLAN 20 over a trunk without allowing guest VLAN 30.',{'Access VLAN':['30 · Guest','20 · Staff'],'Trunk allow list':['10 only','10, 20, 30','10, 20']},(v,t)=>{
    const pass=t===1||(v&&t===2);
    return result(pass&&t===2,path(['Access','802.1Q','Trunk','Peer'],pass?3:2,!pass)+strip([['Ingress','Untagged'],['Tag',v?20:30],['Egress',pass?'Untagged':'None']]),pass?'Frame switched':'VLAN pruned','Access ports assign the VLAN. The trunk carries allowed tagged traffic between switches. Both peer access ports here follow the selected VLAN.');
  });
  lab('7.7','Edge port hardening','Authenticate the endpoint, reject untrusted DHCP offers and validate ARP.',{'802.1X':onOff,'DHCP snooping':onOff,'ARP inspection':onOff},(a,d,i)=>result(a&&d&&i,table(['Control','Test','Result'],[['802.1X','Unknown device',a?'Deny':'Pass'],['Snooping','Rogue offer',d?'Drop':'Pass'],['DAI','Wrong MAC',i?d?'Drop':'No binding':'Pass']]),`${a+d+i*d} of 3 protections ready`,'In this design DAI uses the binding learned by DHCP snooping. Each row tests a separate event.'));

  // 08 · Address interpretation
  lab('8.1','Octet composer','Tap the bits to build 10101010. Watch the decimal address change.',{'Last octet':range(0,255,128)},n=>result(n===170,octet(n)+terminal(bits(n).split('').flatMap((v,i)=>+v?[128>>i]:[]).join(' + ')||'0'),`192.0.2.${n}`,'Each column with a 1 contributes its weight. Eight positions hold values from 0 to 255.'));
  lab('8.2','Class boundary finder','Find the first historical class C network by adjusting the first byte.',{'First byte':range(1,255,126)},n=>{
    const i=[128,192,224,240,256].findIndex(x=>n<x);
    return result(n===192,binary(n,Math.min(i+1,4))+strip([['Class','ABCDE'[i]],['Legacy use',['/8','/16','/24','Multicast','Reserved'][i]]]),`${n}.0.0.1`,'Leading bits determined the class. Special ranges such as 127/8 override normal use. Modern routing uses prefix lengths.');
  });
  lab('8.3','Private range boundary','Find the highest second octet inside the private 172 block.',{'Second octet':range(0,63,32)},n=>{
    const inside=n>=16&&n<=31;
    return result(n===31,binary(n,4)+strip([['Prefix','172.16/12'],['Test',`172.${n}.0.1`],['High bits',bits(n).slice(0,4)]]),inside?'RFC 1918 address':'Outside RFC 1918','The first four bits of the second octet must equal 0001. Other private blocks are 10/8 and 192.168/16.');
  });
  lab('8.4','Scope tracer','Find the self-assigned IPv4 address that can reach a peer on the link.',{'Address':['127.0.0.1','100.64.1.2','169.254.7.9','255.255.255.255','224.0.0.1']},i=>result(i===2,path(['Host','LAN','Provider'],[0,2,1,1,1][i]),['Loopback','Shared address space','Link-local','Limited broadcast','All hosts multicast'][i],['Traffic returns inside the host.','A provider can use this range behind carrier-grade NAT.','A peer on this link can reply. Routers do not forward it.','This reaches the local broadcast domain.','This group stays on the local link.'][i]));
  lab('8.5','Registry delegation','Follow an allocation for an ISP in India through the registry chain.',{'Region':['North America','Europe','Asia Pacific','Africa','Latin America'],'Stage':stages('Global','Regional','ISP','Customer')},(r,i)=>{
    const rir=['ARIN','RIPE NCC','APNIC','AFRINIC','LACNIC'][r];
    return result(i===3&&r===2,path(['IANA',rir,'ISP','Customer'],i),['Global pool',rir+' region','Provider block','Customer prefix'][i],'India is in the APNIC service region. This simplified path omits national registries. Address allocation and route advertisement are separate steps.');
  });

  // 09 · Subnet calculations for conventional IPv4 LANs
  const cidr=()=>range(24,30,24);
  const block=p=>2**(32-p);
  const mask=p=>256-block(p);
  lab('9.1','Broadcast domain splitter','Split a /24 into four equal LANs while keeping room for 60 hosts per LAN.',{'Prefix':cidr()},p=>{
    const n=block(p);
    return result(p===26,slots(64,i=>Math.floor(i/(n/4))%2?'odd':'even')+strip([['LANs',256/n],['Hosts each',n-2],['Reserved',512/n]])+meter('Seats needed',60,n-2),`192.168.1.0/${p}`,`Each square represents four addresses. Alternating colors mark separate VLANs. The first block spans .0 to .${n-1}.`);
  });
  lab('9.2','CIDR mask workbench','Create a mask ending in 224. Check the network bits in the final octet.',{'Network bits':cidr()},p=>result(p===27,binary(mask(p),p-24)+terminal(`255.255.255.${mask(p)}   /${p}`),`${32-p} host bits remain`,'The mask starts with consecutive ones. The remaining zeros mark the host portion.'));
  lab('9.3','Host capacity budget','Fit the selected team into the smallest conventional subnet.',{'Team size':['12','30','50','120'],'Prefix':cidr()},(t,p)=>{
    const n=[12,30,50,120][t],size=block(p);
    return result(size-2>=n&&size/2-2<n,meter('Host demand',n,size-2)+strip([['Total',size],['Network','.0'],['Broadcast','.'+(size-1)]]),size-2>=n?`${size-2-n} seats unused`:'Insufficient capacity','For these LANs, usable hosts equal two raised to the number of host bits, minus two.');
  });
  lab('9.4','Local or gateway?','Separate host .70 from .101 using the shortest prefix that splits them.',{'Prefix':cidr()},p=>{
    const a=70&mask(p),b=101&mask(p);
    return result(p===27,table(['Host','AND mask','Network'],[70,101].map(n=>[bits(n),bits(mask(p)),'.'+(n&mask(p))]))+path(['Host .70',a===b?'Switch':'Gateway','Peer .101']),a===b?'ARP for peer':'ARP for next hop','Both hosts start with 192.168.1. Compare the masked final bytes to decide which MAC to resolve.');
  });
  lab('9.5','Block boundary finder','Locate the /27 block whose broadcast address ends in .191.',{'Address suffix':range(0,255,140),'Prefix':range(24,30,26)},(n,p)=>{
    const size=block(p),lo=n&mask(p),hi=lo+size-1;
    return result(p===27&&hi===191,strip([['Stride',size],['Network','.'+lo],['Broadcast','.'+hi]])+binary(n,p-24),`Usable .${lo+1} – .${hi-1}`,`Round ${n} down to a multiple of ${size}. The next block begins one address after the broadcast.`);
  });
  lab('9.6','Zone policy designer','Let users reach the web tier while isolating the management subnet.',{'Segmentation':['Flat LAN','Separate VLANs'],'Routing policy':['Allow all','Web only','Deny all']},(v,r)=>{
    const web=!v||r!==2,admin=!v||!r;
    return result(web&&!admin,table(['From users','Path','Result'],[['Web',v?'Routed':'Switched',web?'Allow':'Deny'],['Admin',v?'Routed':'Switched',admin?'Allow':'Deny']]),admin?'Admin exposed':web?'Only web reachable':'Web unavailable','On this flat LAN traffic bypasses the router. Separate VLANs bring the routing policy into the path.');
  });


  // 10 · Forwarding
  lab('10.1','IPv4 header viewer','Deliver a UDP datagram through three routers with exactly one hop remaining.',{'Initial TTL':range(1,12,2),'Transport':['TCP','UDP','ICMP']},(ttl,t)=>{
    const left=Math.max(0,ttl-3);
    return result(left===1&&t===1,strip([['Ver / IHL','4 / 5'],['TTL',left],['Protocol',[6,17,1][t]],['Header','20 B']],1)+path(['Source','R1','R2','R3','Sink'],left?4:ttl,!left),left?'Delivered':'Time exceeded','Each forwarding router decrements TTL. The protocol number selects the next decoder at the destination.');
  });
  lab('10.2','MTU and reassembly','Carry 2,000 payload bytes across a 1,500-byte link in two fragments.',{'MTU':range(600,2100,1200,100,' B'),'Don’t fragment':['Set','Clear']},(mtu,allow)=>{
    const chunk=Math.floor((mtu-20)/8)*8,rows=[];
    if(allow||mtu>=2020) for(let offset=0;offset<2000;offset+=chunk) {
      const len=Math.min(chunk,2000-offset);
      rows.push([offset/8,len,len+20,offset+len<2000?1:0]);
    }
    return result(mtu===1500&&rows.length===2,rows.length?table(['Offset ×8','Data','Total','MF'],rows):terminal('ICMP 3/4  •  Fragmentation needed'),rows.length?`${rows.length} IPv4 packet(s)`:'Router drops datagram','Each fragment carries a 20-byte header. Non-final payloads must be multiples of eight bytes. MF marks more fragments.');
  });
  lab('10.3','ICMP hop locator','Find the first TTL that produces an echo reply from the destination.',{'Probe TTL':range(1,6,1),'Destination':['Respond','Silent']},(t,s)=>result(t===4&&!s,path(['Host','R1','R2','R3','Target'],Math.min(t,4),t<4)+terminal(t<4?`R${t}  ICMP 11/0`:s?'*  Timeout':'Target  ICMP 0/0'),t<4?'Time exceeded':s?'No reply':'Echo reply','A missing response alone does not establish a broken path. A host can filter echo requests.'));
  lab('10.4','Longest prefix match','Route 10.8.4.9 via the most specific route even with its higher metric.',{'Destination':['10.8.7.2','10.8.4.9','192.0.2.1'],'Local route':onOff},(d,r)=>{
    const win=d===2?0:d===1&&r?2:1;
    return result(win===2,table(['Prefix','Metric','Via'],[['0.0.0.0/0',1,'WAN'],['10.8.0.0/16',5,'R1'],...(r?[['10.8.4.0/24',80,'R2']]:[])],win),`Next hop ${['WAN','R1','R2'][win]}`,'First compare the number of matching prefix bits. Metrics can break ties within a routing protocol for the same prefix.');
  });
  lab('10.5','Route selection desk','Make OSPF move to path B by changing the cost of path A.',{'Route source':['Static','OSPF','BGP'],'Path A cost':range(1,30,6)},(p,c)=>{
    const b=p===1?c>12:p===2;
    return result(p===1&&b,table(['Path','Cost','Local pref'],[['A',c,100],['B',12,150]],+b),p===1&&c===12?'Equal cost · A shown':`Path ${b?'B':'A'} selected`,['Static route pins A while available.','OSPF uses the lower total cost. Equal costs can share traffic.','In this example BGP prefers the higher local preference before comparing internal path costs.'][p]);
  });

  // 11 · Address assignment
  lab('11.1','PAT return path','Deliver a reply to the second laptop sharing one public IP.',{'Translation':['Single static mapping','PAT'],'Reply port':['40001','40002','40003']},(pat,p)=>{
    const ok=p===0||p===1&&pat;
    return result(pat&&p===1,table(['Inside','Public port','Protocol'],[['10.0.0.2:40001',40001,'TCP'],...(pat?[['10.0.0.3:40001',40002,'TCP']]:[])],ok?p:-1)+terminal(`Reply → 192.0.2.4:${40001+p}`),ok?`Mapped to laptop ${p+1}`:'No matching entry','Both clients contact the same server. PAT allocates distinct outside ports to distinguish their replies.');
  });
  lab('11.2','DHCP lease trace','Complete a four-message exchange with an available lease.',{'Pool':['Full','One free'],'Message':stages('Discover','Offer','Request','ACK')},(free,i)=>result(free&&i===3,ladder('Client','DHCP',[[1,'Discover'],[-1,'Offer .21'],[1,'Request .21'],[-1,'ACK · 8 hours']],free?i:0),!free?'Waiting for an offer':['Seeking servers','Address proposed','Lease requested','10.0.0.21 bound'][i],'An offer is provisional. The client configures the address after the server acknowledges it and conflict checks pass.'));
  lab('11.3','IPv6 compressor','Use the longest zero run and remove leading zeros for canonical output.',{'Zero run':['None','First','Longest'],'Leading zeros':['Keep','Trim']},(z,t)=>{
    const full='2001:0db8:0000:0000:0012:0000:0000:0000';
    const a=full.split(':').map(x=>t?parseInt(x,16).toString(16):x);
    const out=z===1?a.slice(0,2).join(':')+'::'+a.slice(4).join(':'):z===2?a.slice(0,5).join(':')+'::':a.join(':');
    return result(z===2&&t,terminal(full,'↓',out),`${full.length-out.length} characters saved`,'Use :: once to keep expansion unambiguous. When longest runs tie, choose the first one.');
  });
  lab('11.4','SLAAC address lifecycle','Configure a unique global address from an autonomous /64 prefix.',{'RA prefix':['Absent','2001:db8:7::/64'],'DAD':['Duplicate','Clear'],'Phase':stages('RA','Tentative','Verify')},(r,d,i)=>result(r&&d&&i===2,path(['Router','RA','Host','DAD'],r?i+1:0,r&&i===2&&!d)+terminal(r&&i?'2001:db8:7::42':'fe80::42  ·  link-local'),!r?'No global prefix':!i?'Prefix received':i===1?'Tentative address':d?'Address ready':'Duplicate detected','Neighbor Discovery carries router advertisements and checks whether another node already uses the tentative address.'));

  // 12 · Sockets, headers and transport state
  lab('12.1','Socket dispatcher','Deliver the incoming datagram to the DNS process.',{'Transport':['TCP','UDP'],'Destination port':['443','53','22']},(u,p)=>{
    const dest=u?p===1?1:-1:p===0?0:p===2?2:-1;
    return result(dest===1,table(['Process','Protocol','Port'],[['Web','TCP',443],['DNS','UDP',53],['SSH','TCP',22]],dest),dest<0?'No local listener':`Socket ${['Web','DNS','SSH'][dest]} receives data`,'This host has three listeners. The OS matches both protocol and local port for this destination address.');
  });
  lab('12.2','Connection identity','Open a second TCP flow to the same endpoint by changing only the source port.',{'Client port':['51000','51001'],'Server':['Web A','Web B'],'Protocol':['TCP','UDP']},(p,h,u)=>result(p&&!h&&!u,table(['Source','Destination','Proto'],[['.8:51000','.20:443','TCP'],[`.8:${51000+p}`,`.${20+h}:443`,u?'UDP':'TCP']],1),p||h||u?'Distinct five-tuples':'Identical five-tuples','Each endpoint contributes an IP address and a port. The transport protocol is the fifth field.'));
  lab('12.3','TCP byte accounting','Fit 12 bytes of options and send enough data for the next ACK to equal 1201.',{'Options':range(0,40,0,4,' B'),'Payload':range(0,400,100,20,' B')},(o,n)=>result(o===12&&n===200,strip([['SEQ',1001],['Offset',5+o/4],['Header',20+o+' B'],['Data',n+' B']])+terminal(`Next ACK  ${1001+n}`),`${20+o+n} bytes in this segment`,'Data offset counts 32-bit words. Only the payload advances sequence space in this data segment.'));
  lab('12.4','TCP flag decoder','Find the flags on the server’s normal opening response.',{'Control':['None','SYN','FIN','RST','PSH','URG'],'ACK':onOff},(c,a)=>{
    const flags=[0,2,1,4,8,32][c]+16*a;
    return result(c===1&&a,strip(['URG','ACK','PSH','RST','SYN','FIN'].map((x,i)=>[x,(flags>>(5-i))&1]))+terminal(`Control byte   0x${hex(flags)}`),['No extra control',a?'SYN + ACK':'Opening SYN','Finish sending','Reset signal','Push data','Urgent pointer valid'][c],a?'The acknowledgment field is meaningful. SYN and FIN each consume a sequence number.':'ACK is clear. The acknowledgment field is ignored.');
  });
  lab('12.5','Connection log review','Identify a successful connection in the local service logs.',{'Saved event':['Timeout','Refused','Accepted'],'Evidence':['Client only','Both endpoints']},(e,b)=>result(e===2&&b,terminal('Client  '+['No reply','Connection refused','Connected'][e],b?'Server  '+['No matching record','No listener','Socket accepted'][e]:'Server  unavailable'),['Inconclusive','Connection rejected','Connection established'][e],'Correlate both logs. A timeout can reflect packet loss or filtering. A completed connection confirms the service accepted the client.'));
  lab('12.6','Receive window simulator','Allow exactly 4 KiB of new data with 2 KiB still unacknowledged.',{'Advertised window':range(0,12,4,1,' KiB'),'In flight':range(0,6,2,1,' KiB')},(w,f)=>{
    const free=Math.max(0,w-f);
    return result(free===4&&f===2,slots(12,i=>i<f?'used':i<w?'free':'')+meter('Advertised window',w,12,' KiB')+meter('Outstanding',f,12,' KiB'),`${free} KiB can be sent`,'Each block is 1 KiB. Red is outstanding and green is available. This assumes congestion control allows the full advertised window.');
  });


  // 13 · TCP lifecycle
  lab('13.1','TCP handshake replay','Step through both sequence spaces until the server receives the final ACK.',{'Client ISN':range(10,90,40),'Segment':stages('SYN','SYN + ACK','ACK')},(n,i)=>result(i===2,ladder('Client','Server',[[1,`SYN · seq ${n}`],[-1,`SYN ACK · seq 800 · ack ${n+1}`],[1,`ACK · seq ${n+1} · ack 801`]],i)+strip([['Client',i?'Established':'SYN sent'],['Server',i===2?'Established':'SYN received']]),`Next client byte ${n+1}`,'Each SYN consumes one sequence number. A pure ACK consumes none.'));
  lab('13.2','Listener backlog','Keep all 24 pending opens serviceable with only eight queue slots.',{'Pending requests':range(4,32,24,4),'Overflow cookies':onOff},(n,c)=>{
    const extra=Math.max(n-8,0);
    return result(n===24&&c,meter('Half-open slots',Math.min(8,n),8)+strip([['Stateless replies',c?extra:0],['Dropped',c?0:extra]]),extra&&!c?'Backlog exhausted':'Open requests handled','This simplified listener uses cookies on overflow to defer allocating state until a valid final ACK arrives.');
  });
  lab('13.3','Missing segment recovery','Recover the gap at byte 201 using a retransmission timeout.',{'Recovery':['Wait','Timer expires'],'Out-of-order buffer':['Discard','Keep']},(r,b)=>result(r&&b,strip([['101–200','Received'],['201–300',r?'Retried':'Missing'],['301–400',b?'Buffered':'Discarded']],1)+terminal(`Cumulative ACK  ${r?b?401:301:201}`,!r&&b?'SACK  [301,401)':'No separate SACK block'),r&&b?'All 300 bytes contiguous':'Waiting for more bytes','A cumulative ACK names the first byte still needed. Buffering the later segment avoids sending it twice.'));
  lab('13.4','Graceful close','Let the active closer finish TIME_WAIT after acknowledging the peer FIN.',{'Event':stages('FIN','ACK','Peer FIN','Last ACK','2 × MSL')},i=>result(i===4,ladder('Active','Passive',[[1,'FIN'],[-1,'ACK'],[-1,'FIN'],[1,'ACK'],[0,'Timer expires']],i)+strip([['Active',['FIN_WAIT_1','FIN_WAIT_2','TIME_WAIT','TIME_WAIT','CLOSED'][i]],['Passive',['CLOSE_WAIT','CLOSE_WAIT','LAST_ACK','CLOSED','CLOSED'][i]]]),i===4?'State released':'Closing the connection','TIME_WAIT lets delayed packets age out and allows the last ACK to be repeated if needed.'));
  lab('13.5','Reset incident triage','Correlate a sudden reset with an unexplained endpoint event before escalating.',{'Trace':['Orderly close','Reset'],'Server log':['Restart','No matching event']},(r,unknown)=>result(r&&unknown,terminal(`12:03:10  ${r?'RST received':'FIN / ACK exchange'}`,`12:03:10  ${unknown?'No restart logged':'Service restarting'}`),!r?'Orderly shutdown':unknown?'Review unexplained reset':'Restart is a plausible cause','A reset ends the connection abruptly. A packet alone cannot establish who caused it. Compare endpoint records and preserve evidence.'));

  // 14 · Datagram delivery
  lab('14.1','UDP size budget','Fill a 1,500-byte IPv4 packet with a single UDP datagram and no IP options.',{'Payload':range(1400,1480,1440,1,' B')},n=>result(n===1472,strip([['Source',50000],['Dest',53],['Length',n+8],['Checksum','16 bits']],2)+meter('IP packet',n+28,1500,' B'),n>1472?'MTU exceeded':`${1472-n} bytes spare`,'UDP length includes its eight-byte header. The IPv4 header takes another 20 bytes.'));
  lab('14.2','Loss and latency','Recover all ordered data after the middle transmission is lost.',{'Transport':['UDP','TCP'],'Clock':stages('Send','Arrival','Recovery')},(tcp,i)=>{
    const fixed=tcp&&i===2;
    return result(fixed,strip([['A',i?'Delivered':'Sent'],['B',fixed?'Retried':i?'Lost':'Sent'],['C',!i?'Sent':tcp&&!fixed?'Held':'Delivered']])+terminal('Application  '+(!i?'—':fixed?'ABC':tcp?'A':'AC')),fixed?'Ordered delivery restored':tcp?'TCP preserves order':'Independent datagrams','Plain UDP leaves recovery to the application. TCP holds later bytes until the missing range is available.');
  });
  lab('14.3','Response traffic budget','Keep normal traffic flowing under a 20 Mb/s limit during a recorded surge.',{'Sample':['Normal','Surge'],'Response cap':['None','15 Mb/s','5 Mb/s']},(s,c)=>{
    const incoming=s?80:8,out=Math.min(incoming,[100,15,5][c]);
    return result(s&&c===1,meter('Offered',incoming,100,' Mb/s')+meter('Forwarded',out,100,' Mb/s')+strip([['Normal demand','8 Mb/s'],['Limited',incoming-out+' Mb/s']]),out>20?'Link overloaded':c===2?'Normal demand exceeds cap':'Within link budget','A local response cap can limit excess outbound traffic. In this sample normal demand is 8 Mb/s. Upstream support may be needed for inbound congestion.');
  });
  lab('14.4','Source validation','Drop a packet with a source outside the customer’s assigned /24.',{'Source':['192.0.2.8','198.51.100.7'],'Ingress filter':onOff},(bad,f)=>result(bad&&f,path(['Customer','Filter','Provider'],bad&&f?1:2,bad&&f)+terminal('Allowed source  192.0.2.0/24'),bad&&f?'Invalid source dropped':bad?'Unexpected source passed':'Assigned source accepted','The provider checks packets entering from this customer against the prefixes assigned to that link.'));
  lab('14.5','Independent streams','Deliver the image while the page stream waits for a missing packet.',{'Transport':['TCP + HTTP/2','QUIC + HTTP/3'],'Page packet':['Received','Lost']},(q,l)=>result(q&&l,table(['Stream','Transport','App'],[['Page',l?'Gap':'Ready',l?'Waiting':'Ready'],['Image','Received',l&&!q?'Held':'Ready']],1),l&&!q?'Ordered byte stream blocked':l?'Image can render':'Both streams ready','These responses have no application dependencies. QUIC orders bytes per stream, though both streams still share congestion control.'));

  // 15 · Secure session decisions, using simulated verification results
  lab('15.1','Trust indicators','Protect message contents and confirm the server identity.',{'Channel':['Plain','Encrypted + authenticated data'],'Server identity':['Unchecked','Verified']},(e,v)=>result(e&&v,strip([['Payload',e?'Hidden':'Readable'],['Tampering',e?'Detected':'Unchecked'],['Identity',v?'Known':'Unknown']])+terminal('Visible metadata   IP addresses · timing · size'),e&&v?'Protected session':'Missing assurance','Encryption hides content and authenticated records detect changes. Server verification binds the connection to the intended peer.'));
  lab('15.2','Certificate validator','Restore trust for portal.example with a valid chain, name and date.',{'Issuer':['Unknown','Trusted CA'],'DNS name':['other.example','portal.example'],'Validity':['Expired','Current']},(c,n,t)=>result(c&&n&&t,path(['Client','Trust store','Issuer','Leaf'],!c?1:!n||!t?2:3,!(c&&n&&t))+strip([['Chain',c?'OK':'Fail'],['Name',n?'OK':'Fail'],['Time',t?'OK':'Fail']]),!c?'Unknown issuer':!n?'Hostname mismatch':!t?'Outside validity period':'Checks passed','This model checks three common requirements. A trusted issuer alone cannot establish the correct hostname.'));
  lab('15.3','TLS 1.3 flight recorder','Finish a fresh handshake with a trusted server.',{'Identity':['Untrusted','Trusted'],'Flight':stages('Hello','Key share','Verify','Finished')},(v,i)=>result(v&&i===3,ladder('Client','Server',[[1,'ClientHello + share'],[-1,'ServerHello + share'],[-1,'Encrypted certificate + proof + Finished'],[1,'Finished']],v?i:Math.min(i,2)),i===0?'Parameters proposed':i===1?'Handshake keys available':!v?'Certificate rejected':i===2?'Server authenticated':'Application data ready','This full handshake uses ephemeral key shares. Certificate verification and Finished messages complete authentication before normal data exchange.'));
  lab('15.4','First request policy','Start from an HTTP link and keep the very first network request on HTTPS.',{'Link':['HTTP','HTTPS'],'HSTS state':['Unknown','Cached','Preloaded']},(h,s)=>result(!h&&s,path(['Browser',h||s?'TLS':'HTTP','Site'])+terminal(`First request   ${h||s?'https':'http'}://portal.example`),h||s?'Encrypted from the start':'First hop in cleartext','A cached or preloaded HSTS policy upgrades the URL inside the browser. A server redirect arrives after the first request.'));
  lab('15.5','Mutual TLS gate','Require a trusted client identity as well as a verified server.',{'Gateway':['Server TLS','Mutual TLS'],'Client cert':['Missing','Untrusted','Trusted']},(m,c)=>{
    const pass=!m||c===2;
    return result(m&&pass,path(['Device','mTLS gate','Service'],pass?2:1,!pass)+strip([['Server','Verified'],['Client',!m?'Not requested':pass?'Verified':'Failed']]),pass?'TLS session accepted':'Client authentication failed','The gateway terminates TLS in this model. Mutual TLS adds client authentication. Access permissions are evaluated separately.');
  });


  // 16 · DNS
  lab('16.1','DNS delegation tree','Trace www.example.org to the server that owns the final record.',{'Zone':['example.net','example.org'],'Step':stages('Root','TLD','Authority','Answer')},(z,i)=>{
    const ext=z?'org':'net';
    return result(z&&i===3,path(['Root','.'+ext,'example.'+ext,'www'],i)+terminal(['Query root','Referral → .'+ext,`Referral → ns.example.${ext}`,`www.example.${ext} A 192.0.2.${z+1}`][i]),['Root zone','Top-level zone','Authoritative server','Address returned'][i],'Each referral points to servers for a more specific zone. The final server has the requested A record.');
  });
  lab('16.2','Resolver cache clock','Serve a repeated request without another upstream lookup.',{'TTL elapsed':range(0,90,70,1,' s'),'Query':['First','Repeat']},(t,q)=>{
    const hit=q&&t<60;
    return result(hit,ladder('Stub','Resolver / upstream',[[1,'Recursive question'],[0,hit?'Cache hit':'Root → TLD → authority'],[-1,'A 192.0.2.9']],2)+meter('Existing TTL',q?Math.max(0,60-t):0,60,' s'),hit?'Zero upstream queries':'Three iterative queries','This cold resolver starts with root hints. A cached answer can be reused until its 60-second TTL expires.');
  });
  const records=[['A','192.0.2.7'],['AAAA','2001:db8::7'],['MX','10 mail.example.org.'],['NS','ns.example.org.'],['TXT','"sample text"']];
  lab('16.3','Zone record reader','Choose a service, then click the matching record in the zone.',{'Service':['Mail','IPv6 web','IPv4 web','Zone delegation','Text'],'Record':records.map(r=>r[0])},(s,r)=>{
    const match=[2,1,0,3,4][s]===r;
    return result(match,inspect(['Type','example.org'],records,r,1),match?'Record matches service':'Different record type',['Mail exchange records include a preference and a hostname.','An IPv6 address uses AAAA.','An IPv4 address uses A.','NS identifies the authoritative name servers.','TXT carries text values.'][s]);
  });
  lab('16.4','Resolver validation desk','Reject an invalid signed response before it enters the cache.',{'Signed zone':['Valid response','Invalid signature'],'DNSSEC validation':onOff},(bad,v)=>result(bad&&v,path(['Response','Verify','Cache'],bad&&v?1:2,bad&&v)+terminal(`Resolver status   ${bad&&v?'SERVFAIL':'NOERROR'}`),bad&&v?'Bogus data rejected':v?'Validated response':'No signature check','Assume a signed zone with an established chain of trust. DNSSEC validates origin and integrity, while confidentiality is separate.'));
  lab('16.5','DNS anomaly review','Flag the unusual sample without flagging either baseline.',{'Trace':['Office','Update service','Outlier'],'Alert above':range(0,100,95,5,'%')},(i,t)=>{
    const samples=[12,35,90];
    return result(i===2&&t>=35&&t<90,samples.map((n,j)=>meter(['Office','Updates','Outlier'][j],n,100,'%')).join(''),samples[i]>t?'Review selected trace':'Below alert threshold','Bars show unique names per 100 queries. High diversity warrants context from endpoint logs. It does not prove tunneling.');
  });

  // 17 · Web requests
  lab('17.1','HTTP/1.1 message builder','Submit a complete POST request with a Host header and body separator.',{'Method':['GET','POST'],'Host':onOff,'Blank line':onOff},(p,h,b)=>result(p&&h&&b,terminal(`${p?'POST':'GET'} /notes HTTP/1.1`,...(h?['Host: lab.example']:[]),...(p?['Content-Length: 4']:[]),b?'':'[separator missing]',p?'demo':''),!h?'Missing Host':!b?'Headers unfinished':p?'Four body bytes parsed':'Read request ready','A blank line ends the header section. The body length here counts ASCII bytes only.'));
  lab('17.2','Repeat request sandbox','Create one resource and keep exactly one after three identical writes.',{'Method':['GET','POST','PUT','DELETE'],'Attempts':range(1,4,1)},(m,n)=>{
    const count=[0,n,1,0][m];
    return result(m===2&&n===3,terminal(...Array.from({length:n},(_,j)=>`${j+1}  ${['GET /items','POST /items','PUT /items/7','DELETE /items/7'][m]}  →  ${[200,201,j?200:201,404][m]}`))+strip([['Safe',m?'No':'Yes'],['Idempotent',m===1?'No':'Yes'],['Items',count]]),`${count} items stored`,'This API starts empty. POST allocates an ID each time. PUT replaces one named resource. Idempotence concerns the final state.');
  });
  lab('17.3','HTTP response router','Resolve a protected page through its redirect to a successful response.',{'Request path':['Missing','Old link','Current'],'Follow redirect':onOff,'Credentials':['Absent','Valid']},(p,f,c)=>{
    const status=!p?404:p===1&&!f?301:!c?401:200;
    return result(p===1&&f&&c,terminal(...(p===1&&f?['GET /old  →  301 Location: /new']:[]),`GET /${!p?'missing':p===1&&!f?'old':'new'}  →  ${status}`),`${status} ${({404:'Not Found',301:'Moved Permanently',401:'Unauthorized',200:'OK'})[status]}`,'A redirect changes the destination. The protected destination still requires authentication.');
  });
  lab('17.4','Browser policy tester','Block third-party scripts and framing while keeping first-party scripts working.',{'Script policy':['Any','Self only','None'],'Frame ancestors':['Any','None']},(s,f)=>result(s===1&&f,terminal(`Content-Security-Policy: script-src ${['*',"'self'","'none'"][s]}; frame-ancestors ${f?"'none'":'*'}`)+table(['Browser action','Result'],[['Local script',s===2?'Block':'Allow'],['Remote script',s?'Block':'Allow'],['Embed page',f?'Block':'Allow']]),s===2?'Local app broken':s&&f?'Policy meets requirements':'Policy too broad','script-src controls script sources. frame-ancestors controls which parents may embed this document.'));
  lab('17.5','Stream scheduler','Let two small assets finish while the first stream waits for lost data.',{'Version':['HTTP/1.1','HTTP/2','HTTP/3'],'First asset':['Intact','Loss']},(v,l)=>result(v===2&&l,table(['Asset','Transfer','Render'],['Page','Style','Logo'].map((a,i)=>[a,!i&&l?'Gap':v===0&&i&&l?'Queued':'Received',l&&(!i||v!==2)?'Wait':'Ready'])),['One serial connection','Streams on one TCP connection','Streams over QUIC'][v],'This model uses independent assets and one connection. TCP must deliver bytes in order. QUIC can deliver other complete streams through a gap.'));
  lab('17.6','Edge request routing','Serve a fresh cached asset while the primary origin is down.',{'Cache':['Miss','Expired','Fresh'],'Origin A':['Healthy','Down'],'Backup B':['Healthy','Down']},(c,a,b)=>{
    const hit=c===2,fail=!hit&&a&&b;
    return result(hit&&a,path(['Browser','CDN','Balancer',a?'Origin B':'Origin A'],hit?1:fail?2:3,fail)+strip([['Cache',hit?'HIT':'MISS'],['Origin calls',hit||fail?0:1],['HTTP',fail?503:200]]),hit?'Served at edge':fail?'No healthy origin':a?'Backup selected':'Primary selected','The edge answers fresh hits directly. For misses, the load balancer picks a healthy origin. Stale serving is disabled.');
  });

  // 18 · Browser and server state
  lab('18.1','Cookie jar replay','Keep the user signed in on a second request.',{'Cookie storage':['Blocked','Allowed'],'Step':stages('Login','Store','Revisit')},(s,i)=>result(s&&i===2,ladder('Browser','Server',[[-1,'Set-Cookie · sid=demo'],[0,s?'Saved in jar':'Storage denied'],[1,s?'Cookie · sid=demo':'No cookie']],i),i<2?'Login completed':s?'Session recognized':'Anonymous request','The browser stores the cookie and returns it on matching requests. This session ID is a fictional label.'));
  lab('18.2','Cookie boundary inspector','Allow only the same-site HTTPS request among the four tests.',{'HttpOnly':onOff,'Secure':onOff,'SameSite':['Lax','Strict']},(h,s,l)=>result(h&&s&&l,table(['Test','Cookie available'],[['Script read',h?'No':'Yes'],['Same-site HTTP',s?'No':'Yes'],['Cross-site top-level GET',l?'No':'Yes'],['Same-site HTTPS','Yes']]),`${3-h-s-l} additional exposures`,'Each row isolates one attribute. HttpOnly limits script access. Secure requires HTTPS. Strict withholds the cookie on cross-site navigations.'));
  lab('18.3','Session defence tests','Invalidate the pre-login ID and reject a form missing its CSRF token.',{'Rotate on login':onOff,'Verify CSRF token':onOff},(r,t)=>result(r&&t,table(['Event','Outcome'],[['After login',r?'New ID':'Same ID'],['Old ID used',r?'Reject':'Accepted'],['Missing token',t?'Reject':'Accepted']]),`${r+t} of 2 checks passed`,'Rotation protects the login transition. An independent token check protects state-changing requests in this cookie-based model.'));
  lab('18.4','Logout propagation','Reject an unexpired signed token immediately after logout.',{'Session type':['Server session','Signed JWT'],'Logout':['Pending','Complete'],'Revocation lookup':onOff},(j,l,r)=>{
    const deny=l&&(!j||r);
    return result(j&&l&&r,path(['Browser',j?'Token check':'Session DB','API'],deny?1:2,deny)+strip([['Store',j&&!r?'None':'Checked'],['HTTP',deny?401:200]]),deny?'Credential rejected':'Credential still valid','The server deletes a session on logout. A self-contained token can remain valid until expiry unless the verifier checks revocation.');
  });


  // 19 · Mail transport and authentication
  lab('19.1','Mail delivery trace','Send a message and synchronize it to two devices using the shared mailbox.',{'Read protocol':['POP3 + delete','IMAP'],'Stage':stages('Compose','Submit','Relay','Read')},(m,i)=>result(m&&i===3,path(['MUA','SMTP','Mailbox',m?'IMAP':'POP3'],i)+strip([['Server copy',i<2?'Pending':i===3&&!m?'Deleted':'Present'],['Second device',i===3&&m?'Synced':'—']]),['Local draft','Submitted to MTA','Delivered to store','Client retrieval'][i],'SMTP moves mail between servers. IMAP synchronizes folders. This POP3 client explicitly deletes the server copy after download.'));
  lab('19.2','Envelope inspector','Find a message whose visible author differs from its return-path domain.',{'Mail sample':['Team note','Newsletter','Receipt'],'Show envelope':onOff},(s,e)=>{
    const domain=['team.example','news.example','store.example'][s];
    return result(s===1&&e,terminal(e?`MAIL FROM: bounce@${s===1?'relay.example':domain}`:'[envelope hidden]',`From: updates@${domain}`,'To: reader@example.org'),!e?'Header view only':s===1?'Different domains':'Same domain','A delivery service can legitimately use a separate bounce domain. Inspect authentication and alignment before deciding whether to trust the message.');
  });
  lab('19.3','SPF policy evaluation','Authorize the new relay without accepting unlisted senders.',{'Sender':['192.0.2.10','192.0.2.11','198.51.100.3'],'Relay list':['Original only','Both relays']},(s,p)=>{
    const pass=s===0||s===1&&p;
    return result(s===1&&p,terminal(`v=spf1 ip4:192.0.2.10${p?' ip4:192.0.2.11':''} -all`)+strip([['Envelope','mail.example'],['SPF',pass?'Pass':'Fail']]),pass?'Listed sender':'Unlisted sender','SPF compares the connecting IP with the envelope domain policy. The visible From field is checked separately for DMARC alignment.');
  });
  lab('19.4','DKIM transit check','Keep a relay trace while preserving the signed message.',{'Relay action':['Edit signed subject','Append body text','Add unsigned Received'],'Published key':['Unavailable','Correct']},(a,k)=>result(k&&a===2,table(['Component','Signed','Changed'],[['Subject','Yes',a===0?'Yes':'No'],['Body','Entire',a===1?'Yes':'No'],['Received','No',a===2?'Yes':'No']]),!k?'Key unavailable':a===2?'Signature passes':'Signature fails','This simulation signs the full body and selected headers. The added Received field is outside the signed set.'));
  const alignment=['Fail','Pass · unrelated','Pass · aligned'];
  lab('19.5','DMARC alignment engine','Pass DMARC using aligned DKIM even when SPF fails.',{'SPF':alignment,'DKIM':alignment,'Policy':['Monitor','Quarantine','Reject']},(s,d,p)=>{
    const pass=s===2||d===2;
    return result(!s&&d===2,table(['Mechanism','Pass','Aligned'],[['SPF',s?'Yes':'No',s===2?'Yes':'No'],['DKIM',d?'Yes':'No',d===2?'Yes':'No']])+terminal('From: user@example.org'),pass?'DMARC pass':'Fail · '+['monitor','request quarantine','request rejection'][p],'One passing mechanism must align with the visible From domain. The published policy requests handling of failures.');
  });

  // 20 · Remote administration
  lab('20.1','Remote console comparison','Protect the terminal contents and verify the host before continuing.',{'Session':['Telnet','SSH'],'Host key':['Unknown','Matches','Changed']},(s,k)=>{
    const blocked=s&&k!==1;
    return result(s&&k===1,path(['Admin','Host check','Server'],blocked?1:2,blocked)+terminal('Wire view   '+(!s?'status → online':blocked?'No command sent':'Encrypted records')),blocked?'Verify host out of band':s?'Verified SSH session':'Readable terminal data','Host keys identify the SSH server. This client stops on an unknown or changed key until an administrator verifies it.');
  });
  lab('20.2','SSH forwarding policy','Permit an approved local forward and deny other forwarding types.',{'Policy':['Deny all','Allow all','Local to approved service'],'Request':['Remote','Dynamic','Local approved']},(p,r)=>{
    const ok=p===1||p===2&&r===2;
    return result(p===2&&r===2,table(['Request','Policy decision'],['Remote','Dynamic','Local approved'].map((v,i)=>[v,p===1||p===2&&i===2?'Permit':'Deny']),r),ok?'Request authorized':'Request denied','The gateway enforces both direction and destination in this model. Restricting tunnel scope reduces unnecessary access.');
  });
  lab('20.3','File transfer channels','Use a protected transfer across a single allowed connection.',{'Protocol':['FTP','FTPS','SFTP'],'Allowed connections':['One','Two']},(p,c)=>result(p===2&&!c,strip([['Channel',['FTP','FTP + TLS','SSH'][p]],['Connections',p===2?1:2],['Data',p?'Encrypted':'Clear']]),p!==2&&!c?'Data channel unavailable':p?'Protected transfer':'Cleartext transfer','This FTPS setup protects both control and data connections. SFTP runs a file transfer subsystem over SSH.'));
  lab('20.4','Remote desktop admission','Require gateway authentication and RDP network-level authentication before desktop setup.',{'Protocol':['VNC','RDP'],'Gateway MFA':onOff,'NLA':onOff},(r,g,n)=>result(r&&g&&n,path(['Client',g?'MFA gate':'Direct',r&&n?'NLA':'Session','Desktop'])+strip([['Gateway',g?'Verified':'Absent'],['NLA',r?n?'Required':'Disabled':'N/A']]),r&&g&&n?'Both checks enabled':'Admission policy incomplete','NLA is an RDP feature. A gateway can enforce MFA before the desktop service is reached.'));
  lab('20.5','Bastion access map','Keep the admin service private and require MFA plus an audit trail.',{'Entry':['Public','Bastion'],'MFA':onOff,'Session audit':onOff},(b,m,a)=>result(b&&m&&a,path(b?['Operator','Bastion','Private host']:['Operator','Public host'])+strip([['Direct access',b?'Denied':'Open'],['Identity',m?'MFA':'Password'],['Audit',a?'Recorded':'Off']]),b&&m&&a?'Managed access ready':'Policy gaps remain','Only the bastion is allowed to reach the private host. It can centralize identity checks and session logging.'));


  // 21 · Infrastructure
  lab('21.1','Campus failover','Keep both access floors online during a distribution switch outage.',{'Outage':['None','Distribution A','Access 1'],'Dual uplinks':onOff},(o,d)=>{
    const a=o===2?'Offline':o===1?d?'Dist B':'Offline':'Dist A';
    return result(o===1&&d,table(['Access','Distribution','Core'],[['Floor 1',a,a==='Offline'?'Lost':'Reachable'],['Floor 2','Dist B','Reachable']],0)+path(['Floor 1',a,'Core'],a==='Offline'?1:2,a==='Offline'),a==='Offline'?'Floor 1 isolated':'Both floors online','A backup uplink protects against distribution failure. It cannot recover endpoints attached to a failed access switch.');
  });
  lab('21.2','VPN boundary map','Protect traffic between two entire offices across the provider link.',{'Profile':['Remote access','Site to site'],'Encapsulation':['IPsec transport','IPsec tunnel']},(site,t)=>result(site&&t,path(site?['LAN A','GW A','GW B','LAN B']:['Laptop','VPN gate','Office'])+strip([['Outer IP',t?'Tunnel peers':'Original'],['Protected',t?'Inner IP packet':'IP payload']]),site&&t?'Gateway tunnel ready':'Different protection scope','With ESP encryption in tunnel mode the original packet travels inside a new IP header. Remote access serves an individual device.'));
  lab('21.3','Incident clock alignment','Synchronize the clocks and correlate a link alarm with an interface counter.',{'NTP':onOff,'Syslog':onOff,'SNMP':onOff},(n,l,s)=>result(n&&l&&s,table(['Source','Time','Evidence'],[['Router',l?'09:00:10':'—',l?'Link down':'Missing log'],['Collector',s?n?'09:00:11':'09:02:11':'—',s?'Errors +42':'No poll']]),l&&s?`${n?1:121} s observed gap`:'Evidence missing','Syslog supplies events, SNMP polls counters and NTP corrects the collector’s two-minute clock offset.'));
  lab('21.4','Overlay forwarding','Restore tenant connectivity across the fabric without mixing tenant IDs.',{'Remote VNI':['200','100'],'Controller route':['Absent','Installed'],'Underlay':['Down','Up']},(v,r,u)=>{
    const pass=v&&r&&u;
    return result(pass,path(['VM A','VTEP A','VTEP B','VM B'],!r||!u?1:!v?2:3,!pass)+strip([['Local VNI',100],['Remote VNI',v?100:200],['Route',r?'Known':'Missing']]),!r?'Unknown destination':!u?'Tunnel endpoint unreachable':!v?'Different virtual network':'Overlay delivered','The controller programs reachability. Tunnel endpoints forward frames over the underlay within the selected VXLAN network.');
  });

  // 22 · Defensive telemetry
  lab('22.1','Firewall policy replay','Permit web replies but reject unsolicited packets and disallowed apps.',{'Firewall':['Port filter','Stateful','App aware'],'Application rule':['Any','Web only']},(f,r)=>{
    const decisions=[true,!f,!(f===2&&r)];
    return result(!decisions[2],table(['Recorded traffic','Decision'],['Web reply','Unsolicited reply','Other app on 443'].map((s,i)=>[s,decisions[i]?'Allow':'Drop'])),`${decisions.filter(Boolean).length} flows allowed`,'The port rule accepts matching traffic. State tracking checks existing connections. Application classification adds a separate policy decision.');
  });
  lab('22.2','Inline or mirror?','Alert on a flagged test event and stop it before delivery.',{'Placement':['Mirrored IDS','Inline IPS'],'Sample':['Routine','Flagged'],'Action':['Alert','Block']},(p,s,a)=>{
    const stop=p&&s&&a;
    return result(stop,path(['Source',p?'Inline gate':'Switch','Service'],stop?1:2,stop)+strip([['Sensor',p?'In path':'Copy only'],['Alerts',s],['Delivered',stop?'No':'Yes']]),stop?'Event blocked':s?'Alert only':'Routine traffic','A passive sensor observes a copy. An inline device can enforce a drop when its policy calls for blocking.');
  });
  lab('22.3','Telemetry selector','Keep the DNS question for investigation without retaining raw packet bytes.',{'Record':['IPFIX flow','Zeek DNS log','Packet capture']},i=>result(i===1,terminal('10.0.0.5 → 192.0.2.53   UDP/53',i?'Query: lab.example   A':'Bytes: 70   Packets: 1',i===2?'Payload: 03 6C 61 62 07 …':'No packet bytes'),['Flow summary','Protocol metadata','Raw capture'][i],'This IPFIX template records counters and endpoints. The DNS log parses application fields. A packet capture keeps the original bytes.'));
  lab('22.4','Canary alert drill','Route an unexpected decoy read to the response team with the decoy isolated.',{'Event':['Health check','Unexpected read'],'Alert routing':onOff,'Isolation':onOff},(e,a,i)=>result(e&&a&&i,terminal(`Decoy  ${e?'unrecognized read':'scheduled check'}`,`Network  ${i?'isolated':'shared'}`,`Case queue  ${e&&a?'1 new case':'empty'}`),e&&a?'Alert delivered':'No analyst notification','The scheduled check is allowlisted. An unexpected touch creates a case when routing is enabled. Isolation limits the decoy’s reach.'));

  // 23 · All exercises use fixed, fictional packet data.
  const packets=[['DNS','A lab.example','03 6C 61 62 07 65 78 61 6D 70 6C 65 00'],['TCP','Destination port 443','01 BB'],['HTTP','GET /','47 45 54 20 2F']];
  lab('23.1','Linked packet panes','Select the web request and inspect the actual bytes for its method.',{'Packet':['1 · DNS','2 · TCP','3 · HTTP'],'Field':['Summary','Protocol detail']},(i,d)=>result(i===2&&d,inspect(['No.','Protocol','Info'],packets.map(([p,s],j)=>[j+1,p,s]),i,0)+terminal('Details   '+(d?packets[i][1]:packets[i][0]),'Bytes     '+(d?packets[i][2]:'Select protocol detail')),d?'Field bytes selected':'Packet selected','The list selects a frame. Selecting a decoded field reveals its byte range. Hex 47 45 54 represents ASCII GET.'));
  const filters=['All','UDP only','TCP only'];
  lab('23.2','Filter pipeline','Display just TCP while preserving every packet for later analysis.',{'Capture':filters,'Display':filters},(c,d)=>{
    const all=['UDP','TCP','TCP','UDP','TCP'],matches=(p,f)=>!f||p===(f===1?'UDP':'TCP');
    const kept=all.filter(p=>matches(p,c)),shown=kept.filter(p=>matches(p,d));
    return result(!c&&d===2,strip([['Wire',5],['Saved',kept.length],['Visible',shown.length]])+table(['Frame','Protocol','State'],all.map((p,i)=>[i+1,p,!matches(p,c)?'Not saved':matches(p,d)?'Visible':'Hidden'])),`${kept.length-shown.length} hidden, ${5-kept.length} discarded`,'A display filter works on saved packets. Changing it cannot restore packets excluded at capture time.');
  });
  lab('23.3','TCP stream reassembly','Recover the full request line from an out-of-order capture.',{'Order':['Arrival','Sequence'],'Middle segment':['Missing','Present']},(sort,present)=>{
    const rows=[[11,' HTTP/1.1'],[1,'GET '],...(present?[[5,'/notes']]:[])];
    if(sort) rows.sort((a,b)=>a[0]-b[0]);
    const line=rows.map(r=>r[1]).join('');
    return result(sort&&present,table(['SEQ','Text','Hex'],rows.map(([n,s])=>[n,s,bytes(s)]))+terminal(line),!present?'Six bytes missing':sort?'Request line restored':'Segments out of order','Sequence numbers locate bytes within one direction of a stream. A capture gap cannot be filled by sorting.');
  });
  lab('23.4','Packet timeline investigation','Compare the healthy and stalled traces. Click the first layer missing a reply.',{'Trace':['Healthy','Stalled'],'Inspect':['Local link','DNS','TCP','HTTP']},(bad,i)=>result(bad&&i===2,inspect(['Time','Layer','Observed'],[['0 ms','ARP','Gateway reply'],['4 ms','DNS','A 192.0.2.5'],['9 ms','TCP',bad?'SYN · no reply':'SYN → SYN ACK → ACK'],[bad?'—':'25 ms','HTTP',bad?'No request':'200 OK']],i,1),!bad?'Healthy baseline':i<2?'This step completed':i===2?'First missing reply located':'Application never reached','Follow the first divergence. Here the trace cannot distinguish packet loss, filtering and an unavailable server from silence alone.'));

})();
