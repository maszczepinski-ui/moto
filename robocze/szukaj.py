import io,json,time,re,urllib.request,urllib.parse,urllib.error
from PIL import Image,ImageDraw
UA="MotoRaportBot/1.0 (https://moto-raport.pl)"
def get(u):
    for i in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":UA}),timeout=60).read()
        except urllib.error.HTTPError as e:
            print(e.code,u[:90],flush=True)
            if e.code not in (429,503): return None
            time.sleep(max(int(e.headers.get('retry-after') or 5),5)*(i+1))
        except Exception as e: print(e,flush=True); time.sleep(5)
def api(**p):
    for i in range(15):
        b=get("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(dict(p,format='json',action='query',maxlag=5)))
        d=json.loads(b) if b else {}
        if b and 'error' not in d: return d
        print(d.get('error',{}).get('code'),flush=True); time.sleep(12)
    return {}
out=json.load(open('robocze/kand.json'))
import os
os.makedirs('robocze/pelne',exist_ok=True)
W=json.load(open('robocze/wybor.json')); L=list(W.items())
for a in range(0,len(L),25):
    cz=L[a:a+25]; d=api(titles='|'.join('File:'+x['t'] for _,x in cz),prop='imageinfo',iiprop='url',iiurlwidth=1920)
    m={p['title'][5:]:p['imageinfo'][0]['thumburl'] for p in d.get('query',{}).get('pages',{}).values() if 'imageinfo' in p}
    for s,x in cz:
        b=get(m[x['t']]) if x['t'] in m else None
        print(s,bool(b),flush=True); time.sleep(1)
        if b: open(f'robocze/pelne/{s}.img','wb').write(b)
for s,q in json.load(open('robocze/q.json')).items():
    d=api(generator='search',gsrnamespace=6,gsrlimit=18,gsrsearch=q+' filetype:bitmap',prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=330,iiextmetadatafilter='LicenseShortName|Artist|LicenseUrl|DateTimeOriginal')
    r=[]
    for p in sorted(d.get('query',{}).get('pages',{}).values(),key=lambda p:p['index']):
        i=p['imageinfo'][0];m=i.get('extmetadata',{});g=lambda k:re.sub('<[^>]+>','',str(m.get(k,{}).get('value',''))).strip()
        if i['width']<900: continue
        r.append(dict(t=p['title'][5:],w=i['width'],h=i['height'],lic=g('LicenseShortName'),licurl=g('LicenseUrl'),autor=g('Artist'),data=g('DateTimeOriginal')[:10],url=i['url'],thumb=i.get('thumburl'),str=i['descriptionurl']))
    out[s]=r; print(s,len(r),flush=True)
    sheet=Image.new('RGB',(6*250,4*185),'white'); dr=ImageDraw.Draw(sheet)
    for n,x in enumerate(r[:24]):
        b=get(x['thumb']); time.sleep(.3)
        if not b: continue
        try: im=Image.open(io.BytesIO(b)).convert('RGB')
        except Exception: continue
        im.thumbnail((246,165)); X,Y=n%6*250,n//6*185
        sheet.paste(im,(X,Y+14)); dr.text((X+2,Y+1),f"{n} {x['t'][:40]}".encode('latin1','replace').decode('latin1'),fill='black')
    sheet.save(f'robocze/{s}.jpg',quality=72)
    json.dump(out,open('robocze/kand.json','w'),ensure_ascii=False,indent=1); time.sleep(1)
