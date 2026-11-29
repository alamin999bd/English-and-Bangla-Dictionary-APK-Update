"""Rebuild dictionary data (v2): clean old shards, merge curated meanings, new Bangla pronunciation,
frequency, Bangla->English index, quiz pool, phrases, grammar.
Run: python3 -I post.py <scratchpad>"""
import json, os, re, sys, collections
from wordfreq import zipf_frequency

S = sys.argv[1]
OLD, OUT, CONTENT = S + '/old', S + '/www', S + '/content'
os.makedirs(OUT, exist_ok=True)
CC = {'pron', 'prep', 'art', 'conj', 'aux', 'modal', 'det', 'interj'}
LET = 'abcdefghijklmnopqrstuvwxyz0'

# ---------------- load old shards ----------------
ents = {}
for l in LET:
    p = '%s/d_%s.json' % (OLD, l)
    if os.path.exists(p):
        ents.update(json.load(open(p, encoding='utf-8'))['e'])
print('loaded', len(ents), flush=True)

# ---------------- Bangla cleaning ----------------
import unicodedata
def fix_orth(m):
    m=unicodedata.normalize('NFC',m).replace('\u200c','').replace('\u200d','').replace('\u09AF\u09BC','\u09DF').replace('\u09A1\u09BC','\u09DC').replace('\u09A2\u09BC','\u09DD')
    m = m.replace('ত্তয়', 'ওয়')
    m = re.sub(r'(?<![ঀ-৿])ত্ত', 'ও', m)
    return m

SADHU = re.compile(r'(?<!ম)িয়া$')

def clean_bn(m):
    m = re.sub(r'\s+', ' ', fix_orth(m.strip()))
    m = m.lstrip('-').strip()
    if not m or len(m) > 40 or len(m.split()) > 5:
        return None
    if re.search(r'[A-Za-z0-9]', m) or SADHU.search(m) or 'ত্ত' in m and re.search(r'ত্তয|ত্তঠ|ত্তখ', m):
        return None
    return m

def dedupe(lst):
    out, seen = [], set()
    for x in lst:
        if x and x not in seen:
            seen.add(x); out.append(x)
    return out

for k, e in ents.items():
    if e.get('n'):
        e['n'] = dedupe([clean_bn(m) for m in e['n']])[:18]
        if not e['n']:
            del e['n']; e.pop('q', None); e.pop('g', None)
    if e.get('g'):
        g = [[p, dedupe([clean_bn(m) for m in ms])] for p, ms in e['g']]
        g = [[p, ms] for p, ms in g if ms]
        if g: e['g'] = g
        else: del e['g']

# ---------------- Bangla-script pronunciation v2 ----------------
cmu = {}
for line in open(S + '/data/cmu/cmudict.dict', encoding='utf-8'):
    line = line.split('#')[0].strip()
    if line:
        p = line.split()
        cmu.setdefault(re.sub(r'\(\d+\)$', '', p[0]).lower(), []).append(p[1:])

VOW = {'AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW'}
CONS = {'B': 'ব', 'CH': 'চ', 'D': 'ড', 'DH': 'দ', 'F': 'ফ', 'G': 'গ', 'HH': 'হ', 'JH': 'জ', 'K': 'ক', 'L': 'ল', 'M': 'ম',
        'N': 'ন', 'P': 'প', 'R': 'র', 'S': 'স', 'SH': 'শ', 'T': 'ট', 'TH': 'থ', 'V': 'ভ', 'W': 'ওয়', 'Y': 'ইয়', 'Z': 'জ', 'ZH': 'জ'}
IND = {'AA': 'আ', 'AE': 'অ্যা', 'AH': 'আ', 'AO': 'অ', 'AW': 'আউ', 'AY': 'আই', 'EH': 'এ', 'ER': 'আর', 'EY': 'এ', 'IH': 'ই',
       'IY': 'ই', 'OW': 'ও', 'OY': 'অয়', 'UH': 'উ', 'UW': 'উ'}
DEP = {'AA': 'া', 'AE': '্যা', 'AH': 'া', 'AO': '', 'AW': 'াউ', 'AY': 'াই', 'EH': 'ে', 'ER': 'ার', 'EY': 'ে', 'IH': 'ি',
       'IY': 'ি', 'OW': 'ো', 'OY': 'য়', 'UH': 'ু', 'UW': 'ু'}
HAS = '্'

def to_bn(phones, spell):
    toks = [(p[:-1], int(p[-1])) if p[-1].isdigit() else (p, None) for p in phones]
    ps = [t[0] for t in toks]; st = [t[1] for t in toks]
    o_not_a = ('o' in spell) and ('a' not in spell)
    out, carry, prevv = [], False, False
    n = len(ps)
    for i, p in enumerate(ps):
        nxt = ps[i + 1] if i + 1 < n else None
        prv = ps[i - 1] if i > 0 else None
        if p in VOW:
            dep = DEP[p]
            if p == 'AH' and st[i] == 0:
                dep = 'া' if nxt is None else ''
            elif p == 'AA' and o_not_a:
                dep = ''
            elif p == 'AO':
                dep = 'া' if prv == 'W' else ('ো' if nxt is None else '')
            if carry:
                out.append(dep)
            else:
                out.append('অ' if (p == 'AA' and o_not_a) else IND[p])
            carry = False; prevv = True
            if p == 'ER' and nxt is not None and nxt not in VOW:
                out.append(HAS)
            continue
        if p == 'NG':
            if nxt in VOW:
                if carry: out.append(HAS)
                out.append('ঙ'); carry = True
            else:
                out.append('ং'); carry = False
            prevv = False; continue
        if p == 'R' and prevv and nxt is not None and nxt not in VOW:
            out.append('র' + HAS); carry = False; prevv = False; continue
        if p == 'Y' and nxt in ('UW', 'UH'):
            out.append('ি' if carry else 'ই'); carry = False; prevv = True; continue
        if carry: out.append(HAS)
        out.append(CONS[p]); carry = True; prevv = False
    return ''.join(out)

def bn_pron(key):
    if key in cmu:
        return to_bn(cmu[key][0], key)
    parts = re.split(r"[ _\-]", key)
    if len(parts) > 1 and all(x in cmu for x in parts):
        return ' '.join(to_bn(cmu[x][0], x) for x in parts)
    return None

nb = 0
for k, e in ents.items():
    b = bn_pron(k)
    if b:
        e['b'] = b; nb += 1
print('bangla pron rebuilt', nb, flush=True)

# ---------------- curated meanings ----------------
curated = {}   # word -> OrderedDict pos -> [meanings]
pron_override = {}

def add_cur(word, pos, ms):
    ms = dedupe([clean_bn(m) for m in ms])
    if not ms: return
    d = curated.setdefault(word, collections.OrderedDict())
    d.setdefault(pos, [])
    d[pos] = dedupe(d[pos] + ms)

# (1) first-list from the very first app (hand-written)
attachment = S + '/attachments/40c86920-shobdokosh.html'
src = open(attachment, encoding='utf-8').read()
raw = src[src.index('const RAW = `') + 13: src.index('`;', src.index('const RAW = `'))]
PM = {'adj': 'a', 'adv': 'r', 'n': 'n', 'v': 'v', 'pron': 'pron', 'interj': 'interj', 'num': 'num', 'phr': 'phr'}
nfirst = 0
for line in raw.strip().split('\n'):
    p = line.strip().split('|')
    if len(p) != 5: continue
    w, ipa, pos, bp, ms = p
    pos = PM.get(pos.split('/')[0], 'n')
    add_cur(w, pos, [x.strip() for x in ms.split(';')])
    pron_override[w] = bp
    nfirst += 1

# (2) agent-written vocab files (validate lines)
nv = 0
for i in range(1, 5):
    fp = '%s/vocab_%d.txt' % (CONTENT, i)
    if not os.path.exists(fp): continue
    for line in open(fp, encoding='utf-8'):
        p = line.rstrip('\n').split('|')
        if len(p) != 3 or p[1] not in ('n', 'v', 'a', 'r') or p[0] not in ents: continue
        add_cur(p[0], p[1], p[2].split(';'))
        nv += 1

# (3) advanced vocabulary written by hand
ADV = """serendipity|n|আকস্মিক সৌভাগ্য; হঠাৎ পাওয়া শুভ আবিষ্কার
ephemeral|a|ক্ষণস্থায়ী; অল্পকালীন
resilient|a|দ্রুত সামলে ওঠার ক্ষমতাসম্পন্ন; স্থিতিস্থাপক
eloquent|a|বাকপটু; সুবক্তা
ubiquitous|a|সর্বব্যাপী; সর্বত্র বিদ্যমান
meticulous|a|অতি খুঁতখুঁতে; অত্যন্ত যত্নশীল
candid|a|স্পষ্টবাদী; অকপট
altruism|n|পরার্থপরতা; নিঃস্বার্থ পরোপকার
nostalgia|n|স্মৃতিকাতরতা; অতীতের জন্য আকুলতা
euphoria|n|অতি আনন্দ; উচ্ছ্বাস
benevolent|a|পরোপকারী; দয়ালু
diligent|a|পরিশ্রমী; অধ্যবসায়ী
tenacity|n|দৃঢ়তা; অধ্যবসায়
pragmatic|a|বাস্তববাদী; ব্যবহারিক
empathy|n|সহমর্মিতা; অন্যের অনুভূতি বোঝার ক্ষমতা
integrity|n|সততা; নীতিনিষ্ঠা
solitude|n|নির্জনতা; একাকিত্ব
harmony|n|সামঞ্জস্য; সম্প্রীতি
paradox|n|আপাতবিরোধী উক্তি; স্ববিরোধিতা
legacy|n|উত্তরাধিকার; রেখে যাওয়া কীর্তি
curiosity|n|কৌতূহল
gratitude|n|কৃতজ্ঞতা
perseverance|n|অধ্যবসায়; অটল প্রচেষ্টা
ambition|n|উচ্চাকাঙ্ক্ষা; অভিলাষ
compassion|n|করুণা; সহানুভূতি
sincere|a|আন্তরিক; অকৃত্রিম
humble|a|বিনয়ী; নম্র
vivid|a|উজ্জ্বল; জীবন্ত
zenith|n|চরম শিখর; শীর্ষবিন্দু
nurture|v|লালনপালন করা; পরিচর্যা করা
radiant|a|দীপ্তিমান; উজ্জ্বল
serene|a|প্রশান্ত; নির্মল
tranquil|a|শান্ত; নিস্তরঙ্গ
vigilant|a|সতর্ক; সজাগ
intricate|a|জটিল; সূক্ষ্ম কারুকাজময়
lucid|a|স্বচ্ছ; সহজবোধ্য
mellow|a|কোমল; মোলায়েম
optimism|n|আশাবাদ
pristine|a|অকলুষিত; আদিম অবস্থায় থাকা
reverence|n|গভীর শ্রদ্ধা
thrive|v|সমৃদ্ধ হওয়া; ফুলেফেঁপে ওঠা
unity|n|ঐক্য; একতা
valor|n|বীরত্ব; সাহসিকতা
whimsical|a|খেয়ালি; অদ্ভুত
yearn|v|আকুল হওয়া; তীব্রভাবে চাওয়া
zeal|n|উদ্দীপনা; আগ্রহ
ambiguous|a|দ্ব্যর্থক; অস্পষ্ট
inevitable|a|অনিবার্য
sustainable|a|টেকসই
significant|a|তাৎপর্যপূর্ণ; উল্লেখযোগ্য
consequence|n|পরিণতি; ফল
hypothesis|n|অনুমান; প্রকল্প
inflation|n|মুদ্রাস্ফীতি; স্ফীতি
diverse|a|বৈচিত্র্যময়; ভিন্ন ভিন্ন
accommodate|v|থাকার জায়গা দেওয়া; মানিয়ে নেওয়া
phenomenon|n|ঘটনা; প্রপঞ্চ
abundant|a|প্রচুর
scarce|a|দুষ্প্রাপ্য; অপ্রতুল
obsolete|a|অচল; সেকেলে
predict|v|ভবিষ্যদ্বাণী করা; পূর্বাভাস দেওয়া
eliminate|v|দূর করা; নির্মূল করা
enhance|v|বৃদ্ধি করা; উন্নত করা
implement|v|বাস্তবায়ন করা
negotiate|v|আলোচনার মাধ্যমে মীমাংসা করা; দরকষাকষি করা
reluctant|a|অনিচ্ছুক
vulnerable|a|ঝুঁকিপূর্ণ; অরক্ষিত"""
adv_words = []
for line in ADV.split('\n'):
    w, pos, ms = line.split('|')
    add_cur(w, pos, [x.strip() for x in ms.split(';')])
    adv_words.append(w)

for w, groups in curated.items():
    e = ents.setdefault(w, {'w': w})
    flat = dedupe([m for ms in groups.values() for m in ms])
    old = [m for m in (e.get('n') or []) if m not in flat]
    e['g'] = [[p, ms] for p, ms in groups.items()]
    e['n'] = (flat + old)[:18]
    e['nc'] = len(flat)
    e['v'] = 1
    e.pop('q', None)
    if w in pron_override:
        e['b'] = pron_override[w]
        if not e.get('i'):
            e['i'] = ''
for k, e in ents.items():
    if 'v' not in e and e.get('s') and any(p in CC for p, _ in e['s']) and e.get('n'):
        e['v'] = 1; e['nc'] = min(len(e['n']), 3); e.pop('q', None)
print('curated words', sum(1 for e in ents.values() if e.get('v')), '(first-list %d, vocab lines %d)' % (nfirst, nv), flush=True)

# ---------------- frequency ----------------
for k, e in ents.items():
    z = zipf_frequency(k, 'en')
    if z >= 2.5:
        e['z'] = int(round(z * 10))

# ---------------- Bangla -> English index ----------------
bn_map = collections.defaultdict(list)
for k, e in ents.items():
    ms = e.get('n')
    if not ms: continue
    nc = e.get('nc', 0)
    z = e.get('z', 0)
    for rank, m in enumerate(ms):
        tier = 0 if rank < nc else (2 if e.get('q') else 1)
        bn_map[m].append(((tier, rank, -z, len(k), k), k))
bshards = collections.defaultdict(dict)
for m, lst in bn_map.items():
    lst.sort()
    seen, outl = set(), []
    for _, k in lst:
        if k not in seen:
            seen.add(k); outl.append(k)
        if len(outl) >= 25: break
    bshards['%x' % ord(m[0])][m] = outl
for f in os.listdir(OUT):
    if f.startswith(('b_', 'd_')): os.remove(os.path.join(OUT, f))
for sh, d in bshards.items():
    json.dump({'k': sorted(d), 'e': d}, open('%s/b_%s.json' % (OUT, sh), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('bn keys', len(bn_map), flush=True)

# ---------------- write English shards ----------------
shards = collections.defaultdict(dict)
FIELDS = ('w', 'i', 'b', 'n', 'nc', 'v', 'g', 'q', 'z', 'f', 'x', 'o', 'p', 's')
for k, e in ents.items():
    c = k[0]
    sh = c if 'a' <= c <= 'z' else '0'
    d = {f: e[f] for f in FIELDS if e.get(f) not in (None, '', [])}
    d['w'] = k
    shards[sh][k] = d
for sh, d in shards.items():
    json.dump({'k': sorted(d), 'e': d}, open('%s/d_%s.json' % (OUT, sh), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ---------------- quiz pool, wotd, phrases, grammar, stats ----------------
quiz = []
for w, groups in curated.items():
    if not re.fullmatch(r'[a-z]{3,14}', w): continue
    pos, ms = next(iter(groups.items()))
    if pos not in ('n', 'v', 'a', 'r'): continue
    quiz.append([w, pos, ms[0], ents[w].get('i', '')])
phr = []
for line in open(CONTENT + '/phrases.txt', encoding='utf-8'):
    p = line.rstrip('\n').split('|')
    if len(p) == 3 and re.search(r'[ঀ-৿]', p[2]): phr.append(p)
ORDER = ['parts-of-speech', 'tenses', 'right-form-of-verb', 'subject-verb-agreement', 'articles', 'preposition', 'sentence-connectors',
         'suffix-prefix', 'tag-question', 'changing-sentence', 'punctuation-capitalization', 'with-clues', 'substitution-table']
gr = []
for gid in ORDER:
    fp = '%s/gparts/%s.json' % (CONTENT, gid)
    if os.path.exists(fp):
        gr.append(json.load(open(fp, encoding='utf-8')))
json.dump(gr, open(OUT + '/grammar.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(quiz, open(OUT + '/quiz.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(phr, open(OUT + '/phrases.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
meta = {'words': len(ents), 'defined': sum(1 for e in ents.values() if e.get('s')), 'bangla': sum(1 for e in ents.values() if e.get('n')),
        'verified': sum(1 for e in ents.values() if e.get('v')), 'wotd': adv_words, 'version': 3}
json.dump(meta, open(OUT + '/meta.json', 'w'), separators=(',', ':'))
print('meta', meta, 'quiz', len(quiz), 'phrases', len(phr), 'grammar topics', len(gr))
os.system('du -sh %s' % OUT)
