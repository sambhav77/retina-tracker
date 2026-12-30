/* RETINA TRACKER: STARTER. Not part of the app code the doctor changes.
   It looks after the storage on the phone, starts the app code, tries a new version on a copy of the entries before
   letting it in, and offers a way back if the app cannot start. It holds no patient data and sends nothing anywhere. */
(()=>{
'use strict';
const STORES=['visits','surg','rop','days','kv'],KV=['lists','off','hide','prices','fair','set'],el=document.getElementById('app');
let db=null,cdb=null,code=null,app=null,prompt0=null,asked=false,dead=false,packaged='',stage='Starting',timer=0;

// ---- never a blank or stuck screen: if opening stalls, start again by itself once, then say what is stuck. A slow start that finishes later still opens. ----
const tries=n=>{try{const k='retina-tries',v=+sessionStorage.getItem(k)||0;n?sessionStorage.setItem(k,v+n):sessionStorage.removeItem(k);return v}catch(e){return 1}};
const watch=(ms,what)=>{stage=what;clearTimeout(timer);timer=setTimeout(()=>{if(!tries(1)){location.reload();return}
 rescue('The app is taking too long to open','It is stuck at: '+stage+'.',[],true)},ms)};
const opened=()=>{clearTimeout(timer);tries(0)};
const within=(p,ms,or)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(or),ms))]);
// has the browser agreed not to clear the entries by itself? true, false, or undefined when it cannot say
const askSafe=f=>{try{return Promise.resolve(navigator.storage[f]()).then(v=>host.safe=!!v,()=>host.safe)}catch(e){return Promise.resolve(host.safe)}};

// ---- storage ----
const openDB=(name,stores)=>new Promise((ok,no)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>stores.forEach(s=>r.result.createObjectStore(s));r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('Storage is busy in another window'))});
const tx=(d,stores,mode,f)=>new Promise((ok,no)=>{let t;try{t=d.transaction(stores,mode,mode==='readwrite'?{durability:'strict'}:undefined)}catch(e){no(e);return}let out;t.oncomplete=()=>ok(out&&'result'in out?out.result:out);t.onerror=t.onabort=()=>no(t.error||Error('Could not save'));try{out=f(t)}catch(e){try{t.abort()}catch(x){}no(e)}});
const cGet=k=>tx(cdb,['c'],'readonly',t=>t.objectStore('c').get(k)),cSet=o=>tx(cdb,['c'],'readwrite',t=>{for(const k in o)o[k]===null?t.objectStore('c').delete(k):t.objectStore('c').put(o[k],k)});
async function load(){const r={};await tx(db,STORES,'readonly',t=>{STORES.forEach(s=>{const a=t.objectStore(s);r[s]={};a.getAll().onsuccess=e=>r[s].v=e.target.result;a.getAllKeys().onsuccess=e=>r[s].k=e.target.result})});
 const obj=s=>Object.fromEntries(r[s].k.map((k,i)=>[k,r[s].v[i]])),kv=obj('kv');
 if(!kv.set&&!r.visits.k.length&&!r.surg.k.length&&!r.rop.k.length&&!r.days.k.length)return{data:null}; // new only when nothing at all is saved
 return{schema:kv._schema||1,draft:kv._draft,data:{visits:r.visits.v,surg:r.surg.v,rop:r.rop.v,days:obj('days'),kv:Object.fromEntries(KV.filter(k=>kv[k]!==undefined).map(k=>[k,kv[k]]))}}}
const download=(name,x,type)=>{const u=URL.createObjectURL(new Blob([x],{type})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};

// ---- running a piece of app code ----
const run=text=>new Promise((ok,no)=>{const u=URL.createObjectURL(new Blob([text],{type:'text/javascript'})),s=document.createElement('script');let err='';const h=e=>{err=e.message};addEventListener('error',h);
 const end=()=>{removeEventListener('error',h);URL.revokeObjectURL(u);s.remove()};delete window.RetinaApp;
 s.onload=()=>{end();window.RetinaApp&&window.RetinaApp.start?ok(window.RetinaApp):no(Error(err||'The app code did not load'))};s.onerror=()=>{end();no(Error('The app code did not load'))};s.src=u;document.head.append(s)});

// ---- trying a new version: in a sealed frame that cannot reach the storage, on a copy of the entries ----
const TRIAL=`onmessage=async e=>{const{code,data,schema}=e.data,say=m=>parent.postMessage(m,'*');let bad='';addEventListener('error',x=>{bad=x.message+(x.lineno?' (line '+x.lineno+')':'')});try{const s=document.createElement('script');await new Promise((ok,no)=>{s.onload=ok;s.onerror=()=>no(Error('The file could not be run'));s.src=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));document.head.append(s)});const A=window.RetinaApp;if(bad)throw Error(bad);if(!A||!A.start||!A.selfTest)throw Error('window.RetinaApp is missing. The complete file is needed.');if(!/^\\d+(\\.\\d+)*$/.test(A.version||''))throw Error('VERSION is missing or not a number like 1.1');if(A.schema!==schema)throw Error('SCHEMA must stay '+schema);const t=A.selfTest();if(t.length)throw Error('Its own tests failed. '+t.slice(0,5).join('; '));const el=document.getElementById('app'),no=()=>Promise.resolve(),host={trial:true,mode:'phone',installed:true,save:no,replaceAll:no,install:no,download(){},draft(){},code:{version:A.version,text:''}};for(const d of[null,data]){const before=d?[d.visits.length,d.surg.length,d.rop.length,Object.keys(d.days).length].join():'0,0,0,0',a=A.start(el,host,d,{});if(!a||!a.drawAll||!a.counts)throw Error('start() must return stop, drawAll and counts');if(a.drawAll()<20||!el.textContent.trim())throw Error('Some screens are empty');if(a.counts().join()!==before)throw Error('Entries went missing: '+before+' became '+a.counts().join());a.stop()}if(bad)throw Error(bad);say({ok:true,version:A.version})}catch(x){say({ok:false,err:String(x&&x.message||x)})}}`;
const FORBID=[[/\bindexedDB\b|\blocalStorage\b|\bsessionStorage\b|document\.cookie|serviceWorker/,'It opens the phone’s storage directly. Saving must go only through job().'],[/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|RTCPeerConnection|sendBeacon|importScripts|\bimport\s*\(/,'It tries to use the internet. The app must work with no internet.'],[/https?:\/\/(?!www\.w3\.org\/)/,'It refers to a website. The app must not load or open anything from outside.']];
const clean=t=>{t=String(t||'').replace(/^\uFEFF/,'');const m=t.match(/```[a-z]*\r?\n([\s\S]*)\n```/i);return(m?m[1]:t).trim()+'\n'};
async function check(text,data){text=clean(text);
 if(!text.includes('window.RetinaApp')||text.length<20000)return{ok:false,err:'This is not the complete Retina Tracker app code file.'};
 for(const[r,m]of FORBID)if(r.test(text))return{ok:false,err:m};
 data=data||(app?app.data():(await load()).data);
 return new Promise(done=>{const f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts');f.style.cssText='position:fixed;left:-2000px;top:0;width:412px;height:900px;border:0';f.setAttribute('aria-hidden','true');
  const end=r=>{clearTimeout(T);removeEventListener('message',h);f.remove();done(r)},h=e=>{if(e.source===f.contentWindow)end(e.data.ok?e.data:{ok:false,err:String(e.data.err).slice(0,600)})},T=setTimeout(()=>end({ok:false,err:'It took too long to open. It may be stuck in a loop.'}),45000);
  addEventListener('message',h);f.onload=()=>f.contentWindow.postMessage({code:text,data:data?JSON.parse(JSON.stringify(data)):null,schema:1},'*');
  f.srcdoc='<!doctype html><meta charset="utf-8"><div id="app"></div><script>'+TRIAL+'<\/script>';document.body.append(f)})}

// ---- Sync: the newest app code from the app's own web address (GitHub). Only the code comes in; nothing is sent. ----
async function latest(ms=20000){let r;try{r=await fetch('app.js?latest='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(ms)})}catch(e){throw Error('The internet could not be reached. Check the connection and try again.')}
 if(!r.ok)throw Error('The latest version could not be fetched. Try again in a few minutes.');return clean(await r.text())}
const verOf=t=>(t.match(/VERSION='([\d.]+)'/)||[])[1]||'1.0';

// ---- what the app code may ask for ----
const host={
 mode:'phone',installed:false,code:null,safe:undefined,
 protect:()=>askSafe('persist'),
 async save(ch){if(host.mode==='laptop')return;if(dead)throw Error('Open in another window');if(!asked){asked=true;askSafe('persist')}
  await tx(db,STORES,'readwrite',t=>{ch.forEach(c=>c.v===null?t.objectStore(c.s).delete(c.k):t.objectStore(c.s).put(c.v,c.k));t.objectStore('kv').put(1,'_schema')})},
 async replaceAll(d){if(host.mode==='laptop')return;if(dead)throw Error('Open in another window');
  await tx(db,STORES,'readwrite',t=>{const o=n=>t.objectStore(n);STORES.forEach(n=>o(n).clear());['visits','surg','rop'].forEach(n=>d[n].forEach(x=>o(n).put(x,x.id)));for(const k in d.days)o('days').put(d.days[k],k);KV.forEach(k=>d.kv[k]!==undefined&&o('kv').put(d.kv[k],k));o('kv').put(1,'_schema')})},
 draft(x){if(host.mode==='phone'&&!dead&&db)tx(db,['kv'],'readwrite',t=>{t.objectStore('kv').put(x,'_draft')}).catch(()=>{})},
 download,
 async install(){if(!prompt0)return false;const p=prompt0;prompt0=null;p.prompt();const r=await p.userChoice;return r.outcome==='accepted'},
 // the newest code, or '' when this phone already has it
 async latest(){const t=await latest();return t===code.text?'':t},
 check:t=>clean(t).includes('host.latest')?check(t):Promise.resolve({ok:false,err:'This version has no Sync button, so it could not be updated again. Version 1.1 or later is needed.'}),
 async useCode(t,version,keep){t=clean(t);await cSet({...(keep?{}:{previous:{text:code.text,version:code.version}}),current:{text:t,version,pinned:true},boots:0,flash:'Now on version '+version});location.reload()},
 async goBack(){const p=await cGet('previous');if(!p)return;await cSet({current:{text:p.text,version:p.version,pinned:true},previous:null,boots:0,flash:'Back on version '+p.version});location.reload()},
 linkCode:()=>Promise.resolve(packaged),
 // a laptop opens a backup made by a changed version with that same version, after the same check
 openWith(d){if(!d.code||clean(d.code)===code.text)return false;
  (async()=>{const r=await check(d.code,d.data);if(r.ok){try{const A=await run(clean(d.code));app.stop();code={text:clean(d.code),version:r.version,custom:true};host.code={...code};app=A.start(el,host,d.data,{view:{made:d.made}});return}catch(e){}}
   app.stop();const A=await run(code.text);app=A.start(el,host,d.data,{view:{made:d.made+'. Shown with the standard version'}})})();return true}};

// ---- if the app cannot start ----
function rescue(title,why,extra=[],stuck){if(!stuck)opened();dead=false;el.className='';el.innerHTML='';const b=document.createElement('div');b.className='sh';const add=(t,x)=>{const e=document.createElement(t);e.textContent=x;b.append(e);return e};
 add('h1',title);add('p',stuck?'This does not change your entries.':'Your entries are still on this phone.');
 const btn=(l,f)=>{const e=add('button',l);e.type='button';e.onclick=async()=>{e.disabled=true;try{await f()}catch(x){m.textContent=String(x.message||x)}e.disabled=false}};
 extra.forEach(([l,f])=>btn(l,f));btn('Try again',()=>location.reload());
 if(db)btn('Save a backup file',async()=>{const r=await load();if(!r.data)throw Error('There are no entries yet.');download('Retina Tracker backup '+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({app:'Retina Tracker',schema:r.schema,version:'',made:new Date().toLocaleString('en-GB'),data:r.data}),'application/json')});
 const m=add('small',why);el.append(b)}
const taken=()=>{dead=true;const s=document.createElement('div');s.className='shade';s.innerHTML='<div class="sh"><h1>Open in another window</h1><p>Retina Tracker is being used in a newer window. To keep your entries safe, only one works at a time.</p><button type="button">Use it here</button></div>';s.querySelector('button').onclick=()=>location.reload();document.body.append(s)};

// a newer version of the app's files that has already been downloaded is used now, before anything opens
async function newer(){if(!('serviceWorker'in navigator))return false;const g=await navigator.serviceWorker.getRegistration();if(!g||!g.waiting||!navigator.serviceWorker.controller)return false;
 return new Promise(r=>{navigator.serviceWorker.addEventListener('controllerchange',()=>r(true),{once:true});setTimeout(()=>r(false),2000);g.waiting.postMessage('use')})}
async function boot(){
 watch(7000,'getting ready');
 if(await newer().catch(()=>false)){location.reload();return}
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt0=e});
 if('serviceWorker'in navigator&&window.isSecureContext)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
 watch(7000,'opening the phone’s storage');
 try{db=await openDB('retina',STORES);cdb=await openDB('retina-code',['c'])}catch(e){rescue('The phone’s storage could not be opened','Close other Retina Tracker windows and try again. '+(e&&e.message||''));return}
 watch(15000,'reading the entries');
 let L;try{L=await load()}catch(e){rescue('The entries could not be read',String(e&&e.message||e));return}
 const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
 host.mode=mobile||L.data?'phone':'laptop';host.installed=matchMedia('(display-mode: standalone)').matches;
 if(host.mode==='phone'&&navigator.locks)navigator.locks.request('retina',{steal:true},()=>new Promise(()=>{})).catch(()=>taken());
 await within(askSafe('persisted'),500);
 let cur=await cGet('current');const boots=await cGet('boots')||0,flash=await cGet('flash');
 // the code that came with the install. A laptop only views, so it takes the newest when it can.
 const kept=cur&&(cur.pinned||cur.custom);watch(kept?12000:35000,kept?'starting the app':'downloading the app');
 let fresh=false;try{if(host.mode==='laptop'){packaged=await latest(4000);fresh=true}}catch(e){}
 if(!packaged)try{const r=await fetch('app.js',{signal:AbortSignal.timeout(kept?1500:25000)});if(!r.ok)throw 0;packaged=clean(await r.text())}catch(e){packaged=''}
 // a phone keeps the version it has until Sync is tapped (pinned). Phones from before Sync existed move to the installed code once.
 if(!cur||!(cur.pinned||cur.custom)||fresh){if(!packaged&&!cur){rescue('The app could not be opened','Connect to the internet once and try again.');return}
  if(packaged){const n={text:packaged,version:verOf(packaged),pinned:true};await cSet({current:n,...(cur&&cur.text!==packaged?{previous:{text:cur.text,version:cur.version}}:{})});cur=n}}
 code={text:cur.text,version:cur.version,custom:cur.text!==packaged};const prev=await cGet('previous');
 // code without a Sync button of its own is offered the installed code instead
 host.code={...code,previous:prev?prev.version:'',link:code.custom&&packaged&&!code.text.includes('host.latest')?verOf(packaged):''};
 const out=[];if(prev)out.push(['Go back to version '+prev.version,()=>host.goBack()]);
 out.push(['Get the latest version',async()=>{const t=await host.latest();if(!t)throw Error('This is already the latest version.');const r=await check(t);if(!r.ok)throw Error('The latest version did not pass its checks: '+r.err);await host.useCode(t,r.version,true)}]);
 if(code.custom&&packaged)out.push(['Use the version from the first install',async()=>{await cSet({current:null,previous:null,boots:0});location.reload()}]);
 if(boots>=3&&prev){await cSet({boots:0});rescue('Version '+code.version+' keeps failing to open','',out);return}
 await cSet({boots:boots+1,flash:null});
 try{const A=await run(code.text);if(L.data&&L.schema>A.schema)throw Error('The entries were saved by a newer version of the app.');app=A.start(el,host,L.data,{draft:L.draft,flash});opened()}
 catch(e){console.error(e);rescue('Version '+code.version+' could not open',String(e&&e.message||e),out);return}
 setTimeout(()=>cSet({boots:0}).catch(()=>{}),400)}
window.RetinaShell={TRIAL,check,get app(){return app},host};
boot().catch(e=>rescue('The app could not be opened',String(e&&e.message||e)));
})();
