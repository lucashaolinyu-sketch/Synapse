from pathlib import Path
import shutil,json,hashlib
root=Path(__file__).resolve().parent
s=root/'src'
dist=root/'docs'
dist.mkdir(exist_ok=True)
js=['vendor','semester','core','catalog','transfer','assistant','review','insights','drawing','essay','progress','bridge','materials','pair']
code=''.join('<script>\n'+(s/(f+'.js')).read_text().replace('</script','<\\/script')+'\n</script>' for f in js)
licenses=(s/'LICENSE.markdown').read_text().split('GPL version 3')[0]+(s/'pako-LICENSE').read_text()
for f in ['pdf.worker.min.mjs','pdf.min.mjs']:
 code+='<script type="module">\n'+(s/f).read_text().replace('</script','<\\/script')+'\n</script>'
licenses+='\nPDF.js 5.6.205\n'+(s/'PDFJS-LICENSE').read_text()
html=(s/'base.html').read_text().replace('/*STYLE*/',(s/'styles.css').read_text()).replace('<!--code-->',code+'<script>boot()</script>')
html=html.replace('</head>','<!--'+licenses+'--></head>')

(dist/'index.html').write_text(html.replace('<!--manifest-->','<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><script>if(location.protocol!=="file:" && "serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(console.warn)</script>'))
(dist/'app.webmanifest').write_text(json.dumps(dict(name='Synapse 1.3 — Personal Learning OS',short_name='Synapse',start_url='./',display='standalone',background_color='#f6f8fc',theme_color='#315fd2',icons=[dict(src=f'icon-{n}.png',sizes=f'{n}x{n}',type='image/png') for n in (192,512)])))
(dist/'sw.js').write_text("""const prefix='synapse-study-'+self.registration.scope+'@',key=prefix+'synapse-v1.0.0',urls=['./','./index.html','./app.webmanifest','./icon-192.png','./icon-512.png'];
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(urls)));
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
self.onfetch=e=>{
 const request=e.request
 if(request.method!=='GET'||!urls.some(p=>new URL(p,self.registration.scope).href===request.url))return
 e.respondWith((async()=>{
  const cache=await caches.open(key)
  try {
   const r=await fetch(request,{cache:'no-cache'})
   if(r.ok)await cache.put(request,r.clone())
   return r
  } catch(err) {const hit=await cache.match(request);if(hit)return hit;throw err}
 })())
}
""".replace("synapse-v1.0.0","synapse-v"+hashlib.sha256(html.encode()).hexdigest()[:14]))
for size in (192,512):
 name=f'icon-{size}.png'
 shutil.copyfile(s/name,dist/name)
(dist/'.nojekyll').touch()
print('Built docs/index.html')
