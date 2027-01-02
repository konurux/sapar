#!/usr/bin/env python3
# Запускать перед публикацией: вписывает нужные модули в каждую страницу и номер версии в sw.js.
import re, glob, hashlib, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
rd = lambda f: open(f, encoding='utf-8').read()
def wr(f, s):
    if rd(f) != s: open(f, 'w', encoding='utf-8').write(s)
def deps(f, seen):
    for d in re.findall(r"^(?:import|export)\s*(?:[^'\"\n]*?from\s*)?'\./([\w-]+\.js)'", rd(f), re.M):
        if d not in seen: seen.append(d); deps(d, seen)
    return seen
# Данные для админки: base.json на трёх языках
import subprocess
if os.path.exists('../Сервер админки/собрать.mjs'): subprocess.run(['node', '--no-warnings', '../Сервер админки/собрать.mjs'], check=True)
for h in glob.glob('*.html'):
    s = rd(h); seen = []
    for m in re.findall(r'<script type="module" src="([^"]+)"', s): deps(m, seen)
    wr(h, re.sub(r'<!--pre-->.*?<!--/pre-->', '<!--pre-->' + ''.join(f'<link rel="modulepreload" href="{d}">' for d in seen) + '<!--/pre-->', s, flags=re.S))
files = sorted(f for f in glob.glob('*.html') + glob.glob('*.js') + glob.glob('*.css') + ['icon.svg', 'manifest.webmanifest'] if f != 'sw.js')
v = hashlib.sha1(b''.join(f.encode() + open(f, 'rb').read() for f in files + ['refs.json'])).hexdigest()[:10]
sha = lambda f: hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]
sums = {'': sha('index.html'), **{f: sha(f) for f in files + ['refs.json']}}
s = re.sub(r"const V = '[^']*';", f"const V = '{v}';", rd('sw.js'))
wr('sw.js', re.sub(r'const SUMS = \{.*?\};', lambda m: 'const SUMS = ' + repr(sums) + ';', s)); print('версия', v)
