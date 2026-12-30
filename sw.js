// Keeps the app's own files on the phone so it opens with no internet. It never stores or sends entries.
const VERSION='249b96fe61fa';
const FILES=['./','index.html','shell.js','app.js','manifest.webmanifest','fonts/figtree.woff2','fonts/figtree-ext.woff2','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png'];
const NAME='retina-app-'+VERSION,LIST=new Set(FILES.map(f=>new URL(f,registration.scope).pathname));
addEventListener('install',e=>{e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
addEventListener('message',e=>{if(e.data==='use')skipWaiting()});
addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('retina-app-')&&x!==NAME).map(x=>caches.delete(x)))).then(()=>clients.claim()))});
addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(u.origin===location.origin&&e.request.method==='GET'&&u.pathname===new URL('app.js',registration.scope).pathname&&u.searchParams.has('latest'))return; // Sync goes to the internet
 if(u.origin!==location.origin||e.request.method!=='GET'||u.search||!(LIST.has(u.pathname))){e.respondWith(new Response('',{status:404}));return}
 e.respondWith(caches.open(NAME).then(c=>c.match(e.request.mode==='navigate'?'index.html':e.request.url)).then(r=>r||fetch(e.request)))});
