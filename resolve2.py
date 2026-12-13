import json,glob,os,urllib.request,urllib.parse,time
d=os.path.dirname(os.path.abspath(__file__))
authors={a['id']:a for a in json.load(open(os.path.join(d,'data/authors.json')))}
files=sorted(glob.glob(os.path.join(d,'data/quotes-*.json')))
quotes=[]
for f in files: quotes+=json.load(open(f))
def batch_exists(base,titles):
    out={}
    for i in range(0,len(titles),40):
        chunk=titles[i:i+40]
        url=base+'?action=query&titles='+urllib.parse.quote('|'.join(chunk))+'&redirects=1&format=json'
        req=urllib.request.Request(url,headers={'User-Agent':'eqtbas-quotes/1.0 (contact: local)'})
        for attempt in range(3):
            try:
                data=json.load(urllib.request.urlopen(req,timeout=20)); break
            except Exception as e:
                time.sleep(2); data={}
        pages=data.get('query',{}).get('pages',{})
        for pid,p in pages.items():
            if 'missing' not in p:
                out[p['title']]=p['title']
        time.sleep(0.4)
    return out
works=sorted({q['s'] for q in quotes if q.get('s')})
auths=sorted({authors[q['a']]['w'] for q in quotes if q['a'] in authors and authors[q['a']].get('w')})
ws=batch_exists('https://ar.wikisource.org/w/api.php',works)
wp_works=batch_exists('https://ar.wikipedia.org/w/api.php',works)
wp_auth=batch_exists('https://ar.wikipedia.org/w/api.php',auths)
print('wikisource works',len(ws),'wp works',len(wp_works),'wp authors',len(wp_auth))
def pick(q):
    s=q.get('s',''); a=authors.get(q['a'],{})
    if s in ws: return 'https://ar.wikisource.org/wiki/'+urllib.parse.quote(ws[s].replace(' ','_')),'النص في ويكي مصدر'
    if s in wp_works: return 'https://ar.wikipedia.org/wiki/'+urllib.parse.quote(wp_works[s].replace(' ','_')),'صفحة العمل'
    w=a.get('w','')
    if w and w in wp_auth: return 'https://ar.wikipedia.org/wiki/'+urllib.parse.quote(wp_auth[w].replace(' ','_')),'صفحة المؤلف'
    if s: return 'https://archive.org/search?query='+urllib.parse.quote(s+' '+a.get('n','')),'بحث في أرشيف الإنترنت'
    return '',''
stats={'ws':0,'work':0,'author':0,'archive':0}
for f in files:
    arr=json.load(open(f))
    for q in arr:
        u,label=pick(q); q['u']=u; q['ul']=label
        stats[{'النص في ويكي مصدر':'ws','صفحة العمل':'work','صفحة المؤلف':'author'}.get(label,'archive')]+=1
    json.dump(arr,open(f,'w'),ensure_ascii=False,indent=0)
print(stats)
