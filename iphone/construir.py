#!/usr/bin/env python3
"""Monta a versão da Tela de Início em iphone/site e o pacote doze-furos-iphone.zip.

Uso: python3 iphone/construir.py   (os ícones já prontos ficam em iphone/base/icones)
"""
import base64
import hashlib
import json
import pathlib
import re
import shutil
import zipfile

AQUI = pathlib.Path(__file__).resolve().parent
RAIZ, BASE, SITE = AQUI.parent, AQUI / 'base', AQUI / 'site'
JS = ['dados', 'curso', 'revisao', 'som', 'partitura', 'treino', 'app']
# connect-src 'none' na página: o curso não consegue mandar nem buscar nada fora do aparelho
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; "
       "manifest-src 'self'; worker-src 'self'; connect-src {}; base-uri 'none'; form-action 'none'; object-src 'none'")


def troca(texto, a, b):
    assert texto.count(a) == 1, (texto.count(a), a[:100])
    return texto.replace(a, b)


def pagina():
    h = (RAIZ / 'index.html').read_text()
    h, n = re.subn(r'<meta name="claude:search"[^>]*>\n', '', h)
    assert n == 1
    h, n = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>\n', '', h)
    assert n == 1
    h = troca(h, '<meta charset="utf-8">\n', f'''<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP.format("'none'")}">
<meta name="versao" content="@VERSAO@">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Encyclerina">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#11132a">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icones/180.png">
<link rel="icon" type="image/png" href="icones/192.png">
''')
    h = troca(h, 'content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"')
    h = troca(h, '<claude-comment></claude-comment><claude-share></claude-share>', '')
    # iPhones anteriores ao iOS 17.5 não conhecem light-dark(): as mesmas cores, escritas do jeito antigo
    raiz = re.search(r':root\{color-scheme:light dark;(.*?)\}', h, re.S).group(1)
    pares = re.findall(r'(--[a-z-]+):light-dark\((#[0-9a-f]+),(#[0-9a-f]+)\)', raiz)
    assert len(pares) == h.count('light-dark(') == 12, (len(pares), h.count('light-dark('))
    claro, escuro = (';'.join(f'{p[0]}:{p[i]}' for p in pares) for i in (1, 2))
    antigo = f'@supports not (color:light-dark(#000,#fff)){{:root{{{claro}}}@media(prefers-color-scheme:dark){{:root{{{escuro}}}}}}}\n'
    h = troca(h, '</style>\n', antigo + '</style>\n<link rel="stylesheet" href="iphone.css">\n')
    h = troca(h, '<script src="app.js"></script>\n', '<script src="app.js"></script>\n<script src="instalar.js"></script>\n')
    h = troca(h, '<main id="conteudo" tabindex="-1"></main>', '<main id="conteudo" tabindex="-1"><noscript><p>Este curso precisa de JavaScript ligado.</p></noscript></main>')
    assert not re.search(r'<script(?! src=)|\son[a-z]+="', h) and 'https://' not in h, 'a página não pode ter script embutido nem endereço de fora'
    return h


def main():
    if SITE.exists():
        shutil.rmtree(SITE)
    (SITE / 'fontes').mkdir(parents=True)
    (SITE / 'icones').mkdir()
    for n in JS:
        t = (RAIZ / f'{n}.js').read_text()
        assert not re.search(r'\b(eval|fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\s*\(|new Function', t), n
        assert not re.search(r'\son(click|submit|change|input|load|error)=\\?"', t), n
        (SITE / f'{n}.js').write_text(t)
    for n in ['iphone.css', 'instalar.js']:
        shutil.copy(BASE / n, SITE / n)
    for f in sorted((BASE / 'fontes').glob('*.woff2')):
        shutil.copy(f, SITE / 'fontes' / f.name)
    for f in sorted((BASE / 'icones').glob('*.png')):
        shutil.copy(f, SITE / 'icones' / f.name)
    (SITE / 'fontes' / 'LICENCAS.txt').write_text('\n\n'.join(f'{t}\n\n{(BASE / "fontes" / f).read_text()}' for t, f in
                                                  [('Atkinson Hyperlegible Next', 'ofl-atkinson.txt'), ('Lexend', 'ofl-lexend.txt')]))
    (SITE / 'manifest.webmanifest').write_text(json.dumps({
        'id': './', 'name': 'Encyclerina', 'short_name': 'Encyclerina', 'description': 'Curso de ocarina de 12 furos', 'lang': 'pt-BR', 'dir': 'ltr',
        'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#ffffff', 'theme_color': '#ffffff',
        'icons': [{'src': 'icones/192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icones/512.png', 'sizes': '512x512', 'type': 'image/png'},
                  {'src': 'icones/512-recorte.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, ensure_ascii=False, indent=1))
    (SITE / '.nojekyll').write_text('')
    (SITE / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
    pag, sw = pagina(), (BASE / 'sw.js').read_text()
    guardar = sorted(p.relative_to(SITE).as_posix() for p in SITE.rglob('*') if p.is_file() and p.suffix in {'.js', '.css', '.woff2', '.png', '.webmanifest'})
    versao = hashlib.sha256(b''.join([pag.encode(), sw.encode()] + [n.encode() + (SITE / n).read_bytes() for n in guardar])).hexdigest()[:12]
    lista = [['./', '']] + [['./' + n, 'sha256-' + base64.b64encode(hashlib.sha256((SITE / n).read_bytes()).digest()).decode()] for n in guardar]
    (SITE / 'index.html').write_text(pag.replace('@VERSAO@', versao))
    (SITE / 'sw.js').write_text(sw.replace('@VERSAO@', versao).replace('@ARQUIVOS@', json.dumps(lista)))
    (SITE / '_headers').write_text((BASE / '_headers').read_text().replace('@CSP@', CSP.format("'self'")))
    pacote = RAIZ / 'doze-furos-iphone.zip'
    with zipfile.ZipFile(pacote, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in sorted(SITE.rglob('*')):
            if p.is_file():
                i = zipfile.ZipInfo(p.relative_to(SITE).as_posix(), (2026, 1, 1, 0, 0, 0))
                i.compress_type, i.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
                z.writestr(i, p.read_bytes())
    print('versão', versao, len(lista), 'arquivos guardados', pacote.stat().st_size // 1024, 'KB no pacote')


main()
