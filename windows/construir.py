#!/usr/bin/env python3
"""Prepara windows/site a partir de iphone/site. Rode antes: python3 iphone/construir.py"""
import pathlib
import re
import shutil

AQUI = pathlib.Path(__file__).resolve().parent
DE, PARA = AQUI.parent / 'iphone' / 'site', AQUI / 'site'
if PARA.exists():
    shutil.rmtree(PARA)
shutil.copytree(DE, PARA)
# no Windows os arquivos já estão dentro do programa: sai tudo que serve só para instalar pelo navegador
for n in ['sw.js', 'instalar.js', 'manifest.webmanifest', '_headers', '.nojekyll', 'robots.txt']:
    (PARA / n).unlink()
h = (PARA / 'index.html').read_text(encoding='utf-8')
for r in [r'<script src="instalar\.js"></script>\n', r'<link rel="manifest"[^>]*>\n']:
    h, n = re.subn(r, '', h)
    assert n == 1, r
(PARA / 'index.html').write_text(h, encoding='utf-8', newline='\n')
print('windows/site pronto')
