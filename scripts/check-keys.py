# 开发用：检查界面与关卡里用到的文案键都存在，且中英文键一致。用法：python3 scripts/check-keys.py
import glob
import re

zh = open('src/locales/zh.ts').read()
en = open('src/locales/en.ts').read()
have = set(re.findall(r"^  '([^']+)':", zh, re.M))
have_en = set(re.findall(r"^  '([^']+)':", en, re.M))

files = [f for f in glob.glob('src/**/*.ts*', recursive=True) if '.test.' not in f and 'locales' not in f]
used = set()
for f in files:
    s = open(f).read()
    used |= set(re.findall(r"(?<![A-Za-z])t\('([a-zA-Z0-9_.\-]+)'", s))
    used |= set(re.findall(r"n\.push\('([^']+)'\)", s))
    used |= set(re.findall(r"return '((?:step)\.[^']+)'", s))
    used |= set(re.findall(r"'((?:flow|truth|lesson|obs|chat)\.[a-z][^']+)'", s))
    used |= set(re.findall(r"key: '([a-z]+\.[^']+)'", s))

types = open('src/engine/types.ts').read()
chs = re.findall(r"'(\w+)'", re.search(r"export type ChapterId = ([^;]+);", types).group(1))
ids = re.findall(r"\{ id: '([a-z]+)'", open('src/levels/handbook.ts').read())
groups = re.findall(r"'(\w+)'", re.search(r"group: ([^;]+);", open('src/levels/handbook.ts').read()).group(1))
sources = re.findall(r"\| '([\w-]+)'", re.search(r"export type ObsSource =([^;]+);", types).group(1))
dyn = []
for c in chs:
    dyn += [f'day.{c}.num', f'day.{c}.title', f'deb.{c}.title', f'ghost.greet.{c}', f'chat.waiting.{c}', f'chat.done.{c}',
            f'caught.{c}.2', f'caught.{c}.3', f'caught.{c}.5', f'room.idle.{c}', f'room.routerLine.{c}', f'room.phoneLine.{c}',
            f'sms.{c}.1', f'sms.{c}.2', f'stars.clear.yes.{c}'] + [f'hint.{c}.{i}' for i in range(1, 5)]
    for k in ['precise', 'grounded']:
        for y in ['yes', 'no']:
            dyn.append(f'stars.{k}.{y}.{c}')
for i in ids:
    for f in ['title', 'what', 'seen', 'careful']:
        dyn.append(f'hb.{i}.{f}')
dyn += [f'hb.group.{g}' for g in groups]
dyn += [f'obs.source.{s}' for s in sources]
for m in ['script', 'site', 'all']:
    dyn += [f'ext.mode.{m}', f'notice.ext.{m}']
for k in re.findall(r"'([\w.-]+\.test)'", open('src/levels/world.ts').read()):
    dyn.append(f'dom.{k}')
for v in set(re.findall(r"^\s+'[\w.-]+': '(\w+)',$", open('src/levels/world.ts').read().split('export const CATEGORY')[1].split('};')[0], re.M)):
    dyn.append(f'cat.{v}')
for w in ['ajie', 'lin', 'me', 'mom', 'narr', 'ghost', 'fuli']:
    dyn.append(f'who.{w}')
for r in ['perfect', 'good', 'ok']:
    dyn += [f'end.4.{r}', f'end.5.{r}', f'end.rank.{r}']
used |= set(dyn)
missing = sorted(k for k in used if k not in have and not k.endswith('.') and not k.startswith('.') and '${' not in k)
print('missing:', missing)
print('zh-only:', sorted(have - have_en), 'en-only:', sorted(have_en - have))
