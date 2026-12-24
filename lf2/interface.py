# Fabrique l'appli LF2 à partir de page.html (la source NM1). Usage : python3 lf2.py
import json,re,datetime
SITE='/home/claude/directs-nm1/site/lf2/'; VERSION='lf2-v1'
s=open('page.html').read(); d=json.load(open(SITE+'data.json'))
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]); s=s.replace(a,b)
def bloc(debut,fin,b):
    global s
    assert s.count(debut)==1,(s.count(debut),debut); i=s.index(debut); j=s.index(fin,i+len(debut))+len(fin); s=s[:i]+b+s[j:]
CL={'AUL':('Aulnoye','@asabasketLF2/streams','13660-aulnoye','c8400c 141414'),
'FEY':('Feytiat','@feytiatbasket8713/streams','14901-feytiat','b40018 141414'),
'GEI':('Geispolsheim','@CJSGeispolsheim-67118/streams','15707-geispolsheim','183054 f09024'),
'MDV':('Mondeville','@USOMondevilleBasket/streams','2660-mondeville','dc0018 161616'),
'MON':('Monaco','@monaco_basket/streams','14717-monaco','cc0c22 f2f2f5'),
'MTB':('Montbrison','@ForezBasketball/streams','13657-montbrison','007a42 d8f0e4'),
'NIC':('Nice','@CavigalNiceBasket06/streams','2662-nice','242424 d41c28'),
'PFF':('Pôle France','@FFBB_officiel/streams','13656-pole-france','182454 0062b8'),
'RBH':('Rouen Bihorel','https://delaunayplus.com/','15455-rouen-bihorel','0048c0 d8dcfa'),
'RMS':('Reims','@champagnebasketfeminin4271/streams','13655-reims','1a1824 d0187e'),
'ROC':('Roche Vendée','@larochevendee/streams','449-roche-vendee','c01e20 3a1810'),
'SAH':('Saint-Amand','@saintamandhainautbaskettv5473/streams','2657-saint-amand','90c024 141414'),
'TRI':('Trith-Saint-Léger','@Hainauttv/streams','15708-trith-saint-leger','000c48 fccc0c'),
'VOI':('Voiron','@PaysVoironnaisBasketClubPVBC/streams','14708-voiron','483c84 d41c6a')}
J=lambda i,f=lambda x:x:'{'+','.join(f"{k}:{json.dumps(f(v) if i is None else v[i],ensure_ascii=False)}" for k,v in CL.items())+'}'
bloc('const LOGOS={','\n','const LOGOS={'+','.join(f"{k}:'logos/{k}.svg'" for k in CL)+'};\n')
bloc('const C={ANG','};','const C='+J(None,lambda v:[v[0],v[1]])+';')
bloc('const F={ANG','};','const F='+J(2)+';')
bloc('const K={ANG','};','const K='+J(3)+';')
# données de secours, si data.json ne répond pas : la dernière journée jouée et les prochaines
auj=datetime.date.today().isoformat(); der=[m for m in d['matchs'] if m['s']][-7:]; pro=[m for m in d['matchs'] if not m['s']][:21]
bloc('let M=`','`','let M=`'+'\n'.join(' '.join([m['d'],m['h'],m['j'],'-',m['a'],m['b'],m['s'] or '-',m['v'] or '-',m['x']]) for m in der+pro)+'`')
r("return{x,d,h,j,p,a,b,","return{x,d,h,j,p:'',a,b,")
bloc("const T={A:'","'};","const T={A:'"+','.join(' '.join(map(str,l)) for l in d['classement'])+"'};")
r("let maj='22 décembre'","let maj='25 décembre'"); r('<span id="maj">22 décembre 2026</span>','<span id="maj">25 décembre 2026</span>')
r("// classement FFBB du 22 décembre 2026 :","// classement FFBB du 25 décembre 2026 :")
r("https://nm1.ffbb.com/saison-reguliere/","https://lf2.ffbb.com/saison-reguliere-lf2/")
r("relevés sur nm1.ffbb.com","relevés sur lf2.ffbb.com"); r(" Les matchs du Pôle France n'apparaissent pas dans ce calendrier."," Rouen Bihorel diffuse ses matchs à domicile sur Delaunay+, pas sur YouTube.")
# réglages séparés de la NM1 ; le choix de masquer les scores et de ne pas être compté reste commun
for k in('nm1favori','nm1liens'): s=s.replace(k,k.replace('nm1','lf2'))
r("const o={path,title,event:path!='appli'}","const o={path:'lf2-'+path,title:'LF2, '+title,event:path!='appli'}")
# en-tête
r('<b>SIDE</b></span></a></h1>','<b>SIDE</b></span></a><span class="lig">LF2<small>bêta</small></span></h1>'); r('aria-label="Hoop Side, retour','aria-label="Hoop Side LF2, retour')
r("h1{white-space:nowrap}","h1{white-space:nowrap;display:flex;align-items:center;gap:12px}.lig{display:inline-flex;align-items:baseline;gap:6px;padding:5px 10px 6px;border-radius:9px;background:#fff;color:#0b2a55;font:700 19px/1 'Barlow Condensed',Barlow,sans-serif}.lig small{font:600 13px/1 Barlow,sans-serif;color:#50576f}")
# poule unique
r("</style>\n<main>","@media(max-width:680px){#scores span span{display:inline}#scores{font-size:15px;padding-inline:15px}}\n</style>\n<main>")
r('<div class="seg"><button id="fT" aria-pressed="true">Tout</button><button id="fA" aria-pressed="false">Poule A</button><button id="fB" aria-pressed="false">Poule B</button></div><button id="scores">','<button id="scores">')
r("for(const p of 'TAB')$('f'+p).onclick=()=>{pool=p;for(const q of 'TAB')$('f'+q).setAttribute('aria-pressed',q==p);reset()};\n","")
r("if(pool!='T')$('fT').click();if(!sc","if(!sc"); r("if(pool!='T'&&pool!=m.p)$('fT').click();",""); r("$('fT').click();location","reset();location")
r("Pas de match dans cette poule ce soir-là","Pas de match ce soir-là")
r("ord(R[c].i)+' de la poule '+R[c].p","ord(R[c].i)+' du classement'"); r(".replace('de la ','')","")
r("""<div class="two">${['A','B'].map(p=>`<div><h2>Poule ${p}</h2><table>""","""<div>${['A'].map(p=>`<div><table>""")
r("for(const p of['A','B'])T[p]=(j.classement?.[p]||[])","for(const p of['A'])T[p]=(j.classement||[])")
r("Nationale 1 masculine. ${l.length}","Ligue Féminine 2. ${l.length}")
r("'NM1 basket '","'LF2 basket '")
# exceptions propres à la NM1
bloc("const TAPIS={","};","const TAPIS={};")
r("({CHM:.06,LAV:.13,PFB:.13,SCA:.14})","FILI",2); r("const banniere=","const FILI=/*FILI*/{};\nconst banniere=")
r("c=='FOU'?'Directs sur LSEI':c=='SAL'?'Playlist YouTube':","AIL[c]?'Directs sur '+AIL[c]:")
r("m.a=='SAL'?'Ouvrir la playlist':","AIL[m.a]?(m.l&&st(m)<2?'Voir le direct sur ':m.l?'Voir la page sur ':'Ouvrir ')+AIL[m.a]:")
# clubs qui diffusent ailleurs que sur YouTube
r("const search=q=>","const AIL={RBH:'Delaunay+'};\nconst search=q=>")
r("Y+'watch?v='+vid(m):chan(m.a)","Y+'watch?v='+vid(m):m.l||chan(m.a)")
r(":m.r?'Vidéo retirée'",":AIL[m.a]?'Sur '+AIL[m.a]:m.r?'Vidéo retirée'")
r("x:/^\\d+$/.test(m.x)?m.x:'',n:m.n","x:/^\\d+$/.test(m.x)?m.x:'',l:/^https:\\/\\/(www\\.)?delaunayplus\\.com\\//.test(m.l)?m.l:'',n:m.n")
# partage : lien direct vers l'affiche (les pages d'aperçu viendront à l'ouverture)
r("new URL('m/'+slug(m)+'.html',location.origin+location.pathname).href","location.origin+location.pathname+'#match-'+slug(m)")
r("<title>Hoop Side</title>","<title>Hoop Side LF2</title>")
s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s,count=1)
# contraste : filigrane allégé quand le fond est peu contrasté
def lum(c):
    f=lambda v:(v/255)/12.92 if v/255<=.03928 else ((v/255+.055)/1.055)**2.4
    return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])
rat=lambda a,b:(max(lum(a),lum(b))+.05)/(min(lum(a),lum(b))+.05); rgb=lambda h:[int(h[i:i+2],16) for i in(0,2,4)]
fili={}
for k,v in CL.items():
    a,b=map(rgb,v[3].split()); sombre=lambda c:c[0]*.299+c[1]*.587+c[2]*.114>140; t=lambda c:rgb('12172b') if sombre(c) else [255]*3
    assert rat(a,t(a))>=4.5 and rat(b,t(b))>=4.5,(k,round(rat(a,t(a)),2),round(rat(b,t(b)),2))
    o=.13 if sombre(a) else .17
    while o>.05 and rat([x*(1-o) if sombre(a) else x+o*(255-x) for x in a],t(a))<4.5: o-=.01
    if round(o,2)<(.13 if sombre(a) else .17): fili[k]=round(o,2)
r("/*FILI*/{}",json.dumps(fili)); print('filigranes allégés',fili)
r("// date heure journée poule reçoit","// date heure journée - reçoit"); r("(m.p?', poule '+m.p:'')","''")
for x in('nm1.ffbb','Nationale','poule','Poule',"'fT'",'SAL','FOU'): assert x not in s,(x,s[max(0,s.index(x)-60):s.index(x)+60])
i=s.index('<main>'); h=s.replace('const EMBED=false','const EMBED=location.protocol.startsWith("http")')
tete='<meta name="robots" content="noindex,nofollow"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="../ballon-192.png"><link rel="apple-touch-icon" href="../ballon-192.png"><meta name="theme-color" content="#0b2a55"><meta property="og:type" content="website"><meta property="og:title" content="Hoop Side LF2, version bêta"><meta property="og:description" content="Les matchs de Ligue Féminine 2 en vidéo, au même endroit."><meta property="og:url" content="https://side.hoopdiary.net/lf2/"><meta property="og:image" content="https://side.hoopdiary.net/partage.png"><meta name="twitter:card" content="summary_large_image">'
open(SITE+'index.html','w').write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+tete+'<style>body{margin:0}[hidden]{display:none!important}</style>'+h[:i]+'</head><body>'+h[i:]+'<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{})</script></body></html>')
ic=lambda n,p:{"src":f"../ballon-{n}.png","sizes":f"{n}x{n}","type":"image/png","purpose":p}
json.dump({"name":"Hoop Side LF2","short_name":"Hoop Side LF2","lang":"fr","start_url":"./","scope":"./","display":"standalone","background_color":"#0b2a55","theme_color":"#0b2a55","icons":[ic(192,'any'),ic(512,'any'),ic(512,'maskable')]},open(SITE+'manifest.webmanifest','w'),ensure_ascii=False)
# ne touche qu'à ses propres réserves, jamais à celles de la NM1
open(SITE+'sw.js','w').write('''const N="'''+VERSION+'''";
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(N).then(c=>c.addAll(["./","manifest.webmanifest"])))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("lf2-")&&x!=N).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!="GET"||new URL(r.url).origin!=location.origin)return;e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(N).then(c=>c.put(r,y))}return x}).catch(()=>caches.match(r)))});
''')
