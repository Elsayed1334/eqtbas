#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يولّد صفحات ثابتة لكل اقتباس/مؤلف/موضوع/كولكشن/حزمة + sitemap + robots + topics.js"""
import json, os, re, html, datetime, unicodedata

D = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://eqtbas.itqan-ifrs.com/'
TODAY = datetime.date.today().isoformat()

def load(name):
    s = open(os.path.join(D, 'data.js'), encoding='utf-8').read()
    i = s.index('window.%s=' % name) + len('window.%s=' % name)
    depth = 0
    for j in range(i, len(s)):
        if s[j] == '[':
            depth += 1
        elif s[j] == ']':
            depth -= 1
            if depth == 0:
                return json.loads(s[i:j + 1])
    raise SystemExit('bad data.js')

Q = load('QUOTES'); A = load('AUTHORS'); C = load('CATS'); U = load('UNSURE'); IMG = load('IMAGES')
byA = {a['id']: a for a in A}
catName = {c['id']: c['name'] for c in C}

TR = {
    'ا': 'a', 'أ': 'a', 'إ': 'e', 'آ': 'a', 'ٱ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j',
    'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's',
    'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l',
    'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'a', 'ة': 'a', 'ء': '', 'ؤ': 'o',
    'ئ': 'e', 'ً': '', 'ٌ': '', 'ٍ': '', 'َ': '', 'ُ': '', 'ِ': '', 'ّ': '', 'ْ': '',
}

def slugify(name):
    s = name.strip()
    pre = ''
    if s.startswith('ال') and len(s) > 3:
        pre = 'al-'; s = s[2:]
    out = ''.join(TR.get(ch, '') for ch in s)
    out = re.sub(r'[^a-z0-9]+', '-', out.lower()).strip('-')
    return (pre + out) or 'topic'

# ---------- topics ----------
tags = {}
for q in Q:
    for g in (q.get('g') or []):
        tags[g] = tags.get(g, 0) + 1
TOPICS, used = [], set()
for name, n in sorted(tags.items(), key=lambda kv: (-kv[1], kv[0])):
    if n < 4:
        continue
    sl = slugify(name)
    base = sl; k = 2
    while sl in used:
        sl = base + '-' + str(k); k += 1
    used.add(sl)
    TOPICS.append({'slug': sl, 'name': name, 'count': n})
TOPICS.sort(key=lambda t: (-t['count'], t['name']))

COLS = [
    ('omoma', 'عن الأمومة والأبناء', 'أقوال في الأم والأبناء والتربية، من فلاسفة وأدباء وشعراء.', ['الأم', 'الأبناء', 'التربية'], ''),
    ('tamouh', 'عن الطموح', 'أقوال تدفع للأمام: الطموح والنجاح والعمل.', ['الطموح', 'النجاح', 'العمل'], ''),
    ('sabr', 'عن الصبر', 'الصبر والأمل والقناعة — من الرواقيين إلى الشعراء.', ['الصبر', 'الأمل', 'القناعة'], ''),
    ('ilm', 'عن العلم', 'العلم والمعرفة والكتب في أقوال العلماء والفلاسفة.', ['العلم', 'المعرفة', 'الكتب'], ''),
    ('sadaqa', 'عن الصداقة', 'الصداقة والحب، وأقوال في معنى الرفقة.', ['الصداقة', 'الحب'], ''),
    ('mal', 'عن المال', 'المال والقناعة والغنى والفقر.', ['المال', 'القناعة'], ''),
    ('hurriya', 'عن الحرية', 'الحرية والكرامة والعدل.', ['الحرية', 'الكرامة', 'العدل'], ''),
    ('hob', 'عن الحب', 'أقوال في الحب والحنين.', ['الحب', 'الحنين'], ''),
    ('watan', 'عن الوطن', 'الوطن والانتماء.', ['الوطن'], ''),
    ('waqt', 'عن الوقت', 'الوقت والزمن — أقوال في أن العمر لحظات.', ['الوقت', 'الزمن'], ''),
    ('shajaa', 'عن الشجاعة', 'الشجاعة والخوف والجرأة.', ['الشجاعة', 'الخوف'], ''),
    ('hayah', 'عن الحياة', 'الحياة والوجود والفناء.', ['الحياة', 'الوجود'], ''),
]
COL = [{'slug': s, 'title': t, 'intro': i, 'tags': tg, 'emoji': e} for (s, t, i, tg, e) in COLS]

def norm(s):
    s = s or ''
    s = re.sub(r'[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]', '', s)
    s = s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ٱ', 'ا')
    s = s.replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'ء').replace('ئ', 'ء')
    return re.sub(r'\s+', ' ', s).strip().lower()

def by_tags(tg):
    st = set(norm(x) for x in tg)
    return [q for q in Q if any(norm(g) in st for g in (q.get('g') or []))]

def week_seed(d=None):
    d = d or datetime.date.today()
    t = d + datetime.timedelta(days=3 - (d.weekday()))  # Thursday-based ISO week
    y0 = datetime.date(t.year, 1, 1)
    wk = ((t - y0).days + 1) // 7 + 1
    return t.year * 100 + wk

def seeded_shuffle(arr, seed):
    a = list(arr); s = (seed % 2147483646) + 1
    for i in range(len(a) - 1, 0, -1):
        s = (s * 16807) % 2147483647
        j = s % (i + 1)
        a[i], a[j] = a[j], a[i]
    return a

def pack_list(tg):
    return seeded_shuffle(by_tags(tg), week_seed())[:7]

def day_seed(d):
    return d.year * 1000 + (d.month + 1) * 40 + d.day

# ---------- topics.js ----------
topics_js = 'window.TOPICS=%s;\nwindow.COLLECTIONS=%s;\n' % (
    json.dumps(TOPICS, ensure_ascii=False), json.dumps(COL, ensure_ascii=False))
open(os.path.join(D, 'topics.js'), 'w', encoding='utf-8').write(topics_js)

# ---------- template ----------
TPL = open(os.path.join(D, 'index.html'), encoding='utf-8').read()

def esc(s):
    return html.escape(str(s or ''), quote=True)

def card(q, extra=''):
    a = byA.get(q['a'], {'n': '', 'id': ''})
    tags_html = ''.join('<a class="tag" href="topic/%s/">%s</a>' % (
        next((t['slug'] for t in TOPICS if t['name'] == g), ''), esc(g)) for g in (q.get('g') or []) if any(t['name'] == g for t in TOPICS))
    src = esc(q.get('s', '')) + ((' — ' + esc(q['d'])) if q.get('d') else '') + ((' · ' + esc(q['y'])) if q.get('y') else '')
    link = (' · <a href="%s" rel="nofollow noopener">%s</a>' % (esc(q['u']), esc(q.get('ul', 'المصدر')))) if q.get('u') else ''
    tr = ('<div class="orig" dir="ltr"><span class="origlbl">النص الأصلي</span>“%s”</div>' % esc(q['tr'])) if q.get('tr') else ''
    return ('<article class="qcard %s"><p class="qt">%s</p>%s<div class="qm"><a href="author/%s/">%s</a> '
            '<span class="badge %s">%s</span></div><span class="src">%s%s</span>%s%s</article>') % (
        extra, esc(q['t']), tr, esc(a['id']), esc(a['n']), esc(q.get('l', 'B')),
        {'A': 'موثّق من نص العمل', 'B': 'إسناد مرجعي', 'C': 'شائع النسبة'}.get(q.get('l', 'B'), 'إسناد مرجعي'),
        src, link, ('<div class="tags">%s</div>' % tags_html) if tags_html else '',
        '<p class="ftr-small"><a href="q/%s/">صفحة الاقتباس</a></p>' % esc(q['i']))

def depthfix(t, d):
    if d <= 0:
        return t
    pre = '../' * d
    def rep(m):
        attr, url = m.group(1), m.group(2)
        if re.match(r'^(https?:|//|#|/|data:|mailto:|tel:|javascript:)', url):
            return m.group(0)
        return '%s="%s%s"' % (attr, pre, url)
    return re.sub(r'\b(href|src)="([^"]*)"', rep, t)

def page(path, title, desc, body, jsonld=None, ogtype='article'):
    t = TPL
    t = re.sub(r'<title>.*?</title>', '<title>%s</title>' % esc(title), t, count=1, flags=re.S)
    t = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % esc(desc), t, count=1)
    canon = SITE + (path.rstrip('/') + '/' if path else '')
    t = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % canon, t, count=1)
    t = re.sub(r'<meta property="og:type" content="[^"]*">', '<meta property="og:type" content="%s">' % ogtype, t, count=1)
    t = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="%s">' % esc(title), t, count=1)
    t = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="%s">' % esc(desc), t, count=1)
    t = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="%s">' % canon, t, count=1)
    t = t.replace('<main id="main"></main>', '<main id="main">%s</main>' % body)
    if jsonld:
        t = t.replace('</head>', '<script type="application/ld+json">%s</script>\n</head>' % json.dumps(jsonld, ensure_ascii=False))
    d = len([x for x in path.split('/') if x])
    t = depthfix(t, d)
    out = os.path.join(D, path, 'index.html')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write(t)

urls = [('', TODAY, '1.0')]

# ---------- quote pages ----------
for q in Q:
    a = byA.get(q['a'], {'n': '', 'id': '', 'bio': ''})
    short = q['t'] if len(q['t']) <= 60 else q['t'][:58].rstrip() + '…'
    title = '«%s» — %s | اقتباس' % (short, a['n'])
    src = '، '.join([x for x in [q.get('s'), q.get('d'), q.get('y')] if x])
    desc = ('%s — %s%s' % (q['t'], a['n'], ('، ' + src) if src else ''))[:300]
    related = [x for x in (by_tags(q.get('g') or [])) if x['i'] != q['i']][:6]
    body = ('<div class="sect-h"><h2>اقتباس</h2><a href="./">الرئيسية</a></div>' + card(q, 'today') +
            '<div class="note">صفحة الاقتباس بلينك دائم: <span dir="ltr">%sq/%s/</span> — الاستماع والصور والمنشور الجاهز متاحين من الأزرار فوق.</div>' % (SITE, q['i']) +
            ('<div class="sect-h"><h2>اقتباسات قريبة الموضوع</h2></div>' + ''.join(card(x) for x in related) if related else '') +
            '<div class="sect-h"><h2>من أقوال %s</h2><a href="author/%s/">كلها</a></div>' % (esc(a['n']), esc(a['id'])) +
            ''.join(card(x) for x in [y for y in Q if y['a'] == q['a'] and y['i'] != q['i']][:5]))
    jl = {'@context': 'https://schema.org', '@type': 'Quotation', 'text': q['t'],
          'spokenByCharacter': {'@type': 'Person', 'name': a['n'], 'url': '%sauthor/%s/' % (SITE, a['id'])},
          'citation': src, 'inLanguage': 'ar', 'url': '%sq/%s/' % (SITE, q['i']),
          'isPartOf': {'@type': 'WebSite', 'name': 'اقتباس', 'url': SITE}}
    page('q/' + q['i'], title, desc, body, jl)
    urls.append(('q/%s/' % q['i'], TODAY, '0.7'))

# ---------- author pages ----------
for a in A:
    qs = [q for q in Q if q['a'] == a['id']]
    if not qs:
        continue
    title = '%s — سيرة وأقوال موثقة (%d اقتباسًا) | اقتباس' % (a['n'], len(qs))
    desc = ('%s (%s). %s %d اقتباسًا موثقًا بمصادره.' % (a['n'], a.get('y', ''), a.get('bio', ''), len(qs)))[:300]
    body = ('<div class="author-hd"><h1>%s</h1><div class="meta">%s · %s · %d اقتباسًا</div><p>%s</p>%s</div>' % (
        esc(a['n']), esc(a.get('y', '')), esc(catName.get(a.get('c', ''), '')), len(qs), esc(a.get('bio', '')),
        ('<a href="https://ar.wikipedia.org/wiki/%s" rel="nofollow noopener" style="font-size:.78rem">صفحة المؤلف على ويكيبيديا ↗</a>' % a['w'].replace(' ', '_')) if a.get('w') else '') +
        ''.join(card(q) for q in qs))
    jl = {'@context': 'https://schema.org', '@type': 'Person', 'name': a['n'], 'description': a.get('bio', ''),
          'url': '%sauthor/%s/' % (SITE, a['id']),
          'sameAs': ['https://ar.wikipedia.org/wiki/%s' % a['w'].replace(' ', '_')] if a.get('w') else []}
    page('author/' + a['id'], title, desc, body, jl)
    urls.append(('author/%s/' % a['id'], TODAY, '0.6'))

# ---------- topic pages ----------
for t in TOPICS:
    lst = by_tags([t['name']])
    title = '%s — %d اقتباسًا موثقًا | اقتباس' % (t['name'], len(lst))
    desc = ('أقوال وحكم في %s: %d اقتباسًا موثقًا بمصادره من فلاسفة وأدباء وعلماء، مع صور مشاركة وحزمة أسبوع.' % (t['name'], len(lst)))[:300]
    body = ('<div class="author-hd"><h1>%s</h1><div class="meta">%d اقتباسًا في هذا الموضوع</div></div>'
            '<div class="packbar"><a class="btn primary" href="pack/%s/">حزمة الأسبوع: ٧ اقتباسات</a>'
            '<a class="btn" href="topics/">كل الموضوعات</a></div>' % (esc(t['name']), len(lst), t['slug']) +
            ''.join(card(q) for q in lst))
    page('topic/' + t['slug'], title, desc, body,
         {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': t['name'], 'inLanguage': 'ar',
          'url': '%stopic/%s/' % (SITE, t['slug'])})
    urls.append(('topic/%s/' % t['slug'], TODAY, '0.6'))

# ---------- collection pages ----------
for c in COL:
    lst = by_tags(c['tags'])
    title = '%s — كولكشن اقتباسات موثقة | اقتباس' % c['title']
    desc = ('%s %d اقتباسًا موثقًا بمصادره.' % (c['intro'], len(lst)))[:300]
    body = ('<div class="author-hd"><h1>%s %s</h1><div class="meta">%d اقتباسًا · %s</div><p>%s</p></div>'
            '<div class="packbar"><a class="btn primary" href="pack/%s/">حزمة الأسبوع</a>'
            '<a class="btn" href="collections/">كل الكولكشنات</a></div>' % (
                c['emoji'], esc(c['title']), len(lst), ' · '.join(esc(x) for x in c['tags']), esc(c['intro']), c['slug']) +
            ''.join(card(q) for q in lst))
    page('collection/' + c['slug'], title, desc, body,
         {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': c['title'], 'inLanguage': 'ar',
          'url': '%scollection/%s/' % (SITE, c['slug'])})
    urls.append(('collection/%s/' % c['slug'], TODAY, '0.6'))

# ---------- pack pages ----------
def pack_page(slug, title, tags_list, kind):
    lst = pack_list(tags_list)
    ttl = 'حزمة الأسبوع — %s: ٧ اقتباسات | اقتباس' % title
    desc = ('سبع اقتباسات مختارة في %s، تتنزّل كصور مرة واحدة (ZIP) أو تُطبع PDF أو تُصدَّر منشورات جاهزة للنشر.' % title)[:300]
    body = ('<div class="author-hd"><h1>حزمة الأسبوع · %s</h1><div class="meta">٧ اقتباسات · أسبوع %d</div>'
            '<p>%s</p></div><div class="packbar"><a class="btn primary" href="packs/">كل الحزم</a></div>' % (
                esc(title), week_seed() % 100, esc(desc)) + ''.join(card(q) for q in lst))
    page('pack/' + slug, ttl, desc, body,
         {'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'حزمة الأسبوع — ' + title,
          'numberOfItems': len(lst), 'inLanguage': 'ar'})
    urls.append(('pack/%s/' % slug, TODAY, '0.5'))

for t in TOPICS:
    pack_page(t['slug'], t['name'], [t['name']], 'topic')
for c in COL:
    pack_page(c['slug'], c['title'], c['tags'], 'collection')

# ---------- gallery image pages ----------
for im in IMG:
    q = next((x for x in Q if x['i'] == im['q']), None)
    a = byA.get(q['a'], {'n': ''}) if q else {'n': ''}
    title = 'صورة اقتباس — %s | اقتباس' % (a['n'] or 'حكمة')
    desc = ('صورة جاهزة للمشاركة من اقتباس%s.' % ((' لـ' + a['n']) if a['n'] else ''))[:200]
    body = ('<div class="sect-h"><h2>صورة اقتباس</h2><a href="images/">كل الصور</a></div>'
            '<img class="ifull" src="images/%s" alt="اقتباس">'
            '<div class="img-btns" style="margin-top:14px"><a class="btn primary" href="images/%s" download>تحميل الصورة</a>%s</div>' % (
                im['f'], im['f'],
                ('<a class="btn" href="q/%s/">صفحة الاقتباس</a>' % q['i']) if q else ''))
    page('imgfull/' + im['f'], title, desc, body,
         {'@context': 'https://schema.org', '@type': 'ImageObject', 'contentUrl': SITE + 'images/' + im['f'],
          'name': title, 'inLanguage': 'ar'})

# ---------- simple section pages ----------
SIMPLE = [
    ('topics', 'الموضوعات — كل موضوعات الاقتباسات | اقتباس',
     'كل موضوعات «اقتباس»: العلم، الحب، الحرية، الصبر، الطموح وغيرها، مع عدد الأقوال في كل موضوع.',
     '<div class="author-hd"><h1>الموضوعات</h1><p>%d موضوعًا مستخرجًا من وسوم الأقوال.</p></div>' % len(TOPICS) +
     '<div class="tgrid">%s</div>' % ''.join('<a class="tbox" href="topic/%s/">%s<span>%d</span></a>' % (t['slug'], esc(t['name']), t['count']) for t in TOPICS)),
    ('collections', 'كولكشنات جاهزة بالموضوع | اقتباس',
     'كولكشنات مختارة: عن الأمومة، الطموح، الصبر، العلم، الصداقة، المال، الحرية وغيرها.',
     '<div class="author-hd"><h1>كولكشنات جاهزة</h1><p>مجموعات مختارة بالموضوع، كل واحدة قابلة للتصفح والتنزيل.</p></div>' +
     '<div class="cols">%s</div>' % ''.join('<a class="col" href="collection/%s/"><b>%s %s</b><em>%s</em><span class="cnum">%d اقتباسًا</span></a>' % (
         c['slug'], c['emoji'], esc(c['title']), esc(c['intro']), len(by_tags(c['tags']))) for c in COL)),
    ('packs', 'حزمة الأسبوع — ٧ اقتباسات حسب الموضوع | اقتباس',
     'حزمة أسبوعية من ٧ اقتباسات لكل موضوع، تتنزّل كصور مرة واحدة أو تُصدَّر منشورات جاهزة.',
     '<div class="author-hd"><h1>حزمة الأسبوع</h1><p>٧ اقتباسات مختارة حسب الموضوع، تتغيّر كل أسبوع.</p></div>' +
     '<div class="cols">%s</div>' % ''.join('<a class="col" href="pack/%s/"><b>%s</b><em>٧ اقتباسات</em><span class="cnum">فتح</span></a>' % (t['slug'], esc(t['name'])) for t in TOPICS[:24])),
    ('quiz', 'لعبة «مين قال الاقتباس؟» | اقتباس',
     'لعبة عربية: اختار القائل الصحيح من ٤ اختيارات، ١٠ أسئلة ونتيجة، من أقوال موثقة.',
     '<div class="author-hd"><h1>مين قال الاقتباس؟</h1><p>١٠ أسئلة · اختار القائل الصحيح من ٤ اختيارات.</p></div>'),
    ('daily', 'تحدي اليوم — سؤال اقتباس كل يوم | اقتباس',
     'سؤال واحد كل يوم: مين قال اقتباس النهاردة؟ + سلسلة أيام ونقاط.',
     '<div class="author-hd"><h1>تحدي اليوم</h1><p>سؤال واحد كل يوم مع سلسلة أيام.</p></div>'),
    ('favorites', 'المفضلة — اقتباساتك المحفوظة | اقتباس',
     'اقتباساتك المحفوظة على جهازك، مع اقتباس عشوائي وطباعة.',
     '<div class="author-hd"><h1>المفضلة</h1><p>محفوظاتك على هذا الجهاز.</p></div>'),
    ('top', 'أفضل ١٠٠ اقتباس | اقتباس',
     'أفضل ١٠٠ اقتباس مرتبة بحسب التفاعل: القراءة والنسخ والمشاركة والحفظ.',
     '<div class="author-hd"><h1>أفضل ١٠٠ اقتباس</h1><p>مرتبة بحسب التفاعل على الجهاز.</p></div>'),
    ('archive', 'أرشيف اقتباسات الأيام السابقة | اقتباس',
     'اقتباس اليوم لكل يوم من آخر ٦٠ يومًا.',
     '<div class="author-hd"><h1>أرشيف اقتباسات الأيام</h1><p>اقتباس كل يوم لآخر ٦٠ يومًا.</p></div>'),
    ('en', 'English originals — quotes in their original English | اقتباس',
     'Quotes written in English with the Arabic translation, author and source.',
     '<div class="en"><div class="author-hd"><h1>English originals</h1><p>Quotes written in English, with their Arabic translation.</p></div></div>'),
    ('stats', 'إحصاءاتك المحلية | اقتباس', 'أكتر الاقتباسات اللي اتنسخت واتشاركت على جهازك.',
     '<div class="author-hd"><h1>إحصاءاتك</h1><p>تفاعلك على هذا الجهاز فقط.</p></div>'),
    ('me', 'نقاطي وشاراتي | اقتباس', 'نقاطك وشاراتك: قراءة وحفظ ومشاركة وتحدي يومي.',
     '<div class="author-hd"><h1>نقاطي وشاراتي</h1><p>نقاطك وشاراتك على هذا الجهاز.</p></div>'),
    ('suggest', 'اقترح اقتباسًا | اقتباس', 'أرسل اقتباسًا موثقًا بمصدره لمراجعته قبل النشر.',
     '<div class="author-hd"><h1>اقترح اقتباسًا</h1><p>الاقتراح يُراجع قبل النشر.</p></div>'),
    ('review', 'طابور المراجعة | اقتباس', 'مراجعة الاقتراحات قبل النشر.',
     '<div class="author-hd"><h1>طابور المراجعة</h1></div>'),
    ('images', 'صور الحكم والأقوال الجاهزة | اقتباس', '%d صورة اقتباس جاهزة للمشاركة والتحميل.' % len(IMG),
     '<div class="author-hd"><h1>صور الحكم والأقوال</h1><p>%d صورة جاهزة للمشاركة.</p></div>' % len(IMG)),
    ('unsure', 'مقولة شائعة النسبة — لم نتحقق منها | اقتباس',
     'أقوال مشهورة تُنسب خطأً أو بلا إسناد، نعرضها للتنبيه فقط.',
     '<div class="author-hd"><h1>شائعة النسبة — لم نتحقق منها</h1><p>%d مقولة.</p></div>' % len(U)),
    ('about', 'عن اقتباس — المنهج والمصادر | اقتباس',
     'منهج «اقتباس» في التوثيق: لا يُنشر قول بلا مصدر، وما لم نتحقق منه يُعرض في قسم مستقل.',
     '<div class="author-hd"><h1>عن اقتباس</h1><p>كل قول بمصدره، وما لم نتحقق منه في قسم مستقل.</p></div>'),
    ('search', 'البحث في الأقوال | اقتباس', 'ابحث في أقوال وحكم «اقتباس» بالمؤلف أو الموضوع أو الكلمة.',
     '<div class="author-hd"><h1>البحث</h1><p>اكتب كلمة في مربع البحث فوق.</p></div>'),
]
for path, title, desc, body in SIMPLE:
    page(path, title, desc, body, {'@context': 'https://schema.org', '@type': 'WebPage', 'name': title, 'url': SITE + path + '/'})
    urls.append((path + '/', TODAY, '0.5' if path in ('topics', 'collections', 'packs', 'quiz', 'daily') else '0.4'))

# ---------- sitemap ----------
sm = ['<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for p, lm, pr in urls:
    sm.append('  <url><loc>%s%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>' % (SITE, p, lm, pr))
sm.append('</urlset>')
open(os.path.join(D, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(sm) + '\n')

open(os.path.join(D, 'robots.txt'), 'w', encoding='utf-8').write(
    'User-agent: *\nAllow: /\n\nSitemap: %ssitemap.xml\n' % SITE)

# ---------- 404 ----------
open(os.path.join(D, '404.html'), 'w', encoding='utf-8').write(
    '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1">'
    '<title>الصفحة غير موجودة | اقتباس</title><meta name="robots" content="noindex">'
    '<meta http-equiv="refresh" content="0;url=%s"></head>'
    '<body style="background:#0f0d0b;color:#ece5d7;font-family:sans-serif;text-align:center;padding:60px 20px">'
    '<p>الصفحة غير موجودة — بنرجّعك للرئيسية.</p><p><a href="%s" style="color:#e8c877">اقتباس</a></p>'
    '<script>location.replace(%r)</script></body></html>' % (SITE, SITE, SITE))

print('pages:', len(urls), 'topics:', len(TOPICS), 'collections:', len(COL))
