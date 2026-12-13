import json,glob,os,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
d=os.path.dirname(os.path.abspath(__file__))
cache_path=os.path.join(d,'data/_urlcache.json')
cache=json.load(open(cache_path)) if os.path.exists(cache_path) else {}
def api(base,q):
    url=base+'?action=query&list=search&srsearch='+urllib.parse.quote(q)+'&srlimit=2&format=json'
    req=urllib.request.Request(url,headers={'User-Agent':'eqtbas/1.0 (quote library)'})
    try:
        r=json.load(urllib.request.urlopen(req,timeout=15))
        return r['query']['search']
    except Exception as e:
        return []
def resolve(key):
    if not key: return ''
    if key in cache: return cache[key]
    for base,host in (('https://ar.wikisource.org/w/api.php','https://ar.wikisource.org/wiki/'),
                      ('https://ar.wikipedia.org/w/api.php','https://ar.wikipedia.org/wiki/')):
        hits=api(base,key)
        if hits:
            cache[key]=host+urllib.parse.quote(hits[0]['title'].replace(' ','_'))
            return cache[key]
    cache[key]=''
    return ''
files=sorted(glob.glob(os.path.join(d,'data/quotes-*.json')))
quotes=[]
for f in files: quotes+=json.load(open(f))
keys=list({(q.get('w') or q.get('s') or '') for q in quotes})
with ThreadPoolExecutor(max_workers=8) as ex:
    list(ex.map(resolve,keys))
json.dump(cache,open(cache_path,'w'),ensure_ascii=False)
found=0
for f in files:
    arr=json.load(open(f))
    for q in arr:
        k=q.get('w') or q.get('s') or ''
        q['u']=cache.get(k,'')
        if q['u']: found+=1
    json.dump(arr,open(f,'w'),ensure_ascii=False,indent=0)
print('quotes',len(quotes),'with link',found)
