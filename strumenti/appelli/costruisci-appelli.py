#!/usr/bin/env python3
"""Costruisce appelli.json (e SOLO quello) dal testo prodotto da leggi-pagina.js.

Uso:  python3 strumenti/appelli/costruisci-appelli.py LETTURA.txt AAAA-MM-GG [--forza]

- Se il codice di controllo non torna (errore di copiatura) si ferma.
- Se gli appelli futuri crollano sotto il 60% di quelli gia' online si ferma
  (probabile lettura incompleta del sito); --forza per procedere comunque.
- Se non e' cambiato nulla non tocca il file, quindi nemmeno la data "aggiornato".
"""
import json
import sys
from datetime import date, datetime
from pathlib import Path

QUI = Path(__file__).resolve().parent
USCITA = QUI.parent.parent / 'appelli.json'


def leggi(percorso):
    linee = [l.strip() for l in Path(percorso).read_text(encoding='utf-8').splitlines() if l.strip()]
    if not linee or not linee[-1].startswith('CONTROLLO|'):
        sys.exit('ERRORE: manca la riga CONTROLLO in fondo.')
    _, n, h_atteso, _, strane = linee.pop().split('|')
    h = 5381
    for c in '\n'.join(linee):
        h = (h * 33 + ord(c)) % 4294967296
    if len(linee) != int(n) or h != int(h_atteso):
        sys.exit('ERRORE: il testo non corrisponde a quello del sito (copiatura sbagliata). Non ho toccato nulla.')
    if int(strane):
        sys.exit(f'ERRORE: {strane} righe del sito in un formato nuovo. Non ho toccato nulla.')
    return linee


def quando(a):
    return datetime.strptime(a['data'] + ' ' + a['ora'], '%d/%m/%Y %H:%M')


def piatti(dati, oggi):
    return {(m['materia'], a['data'], a['ora'], a.get('tipo', ''), a.get('gruppo', ''), a['doc'])
            for mm in dati['anni'].values() for m in mm for a in m['appelli'] if quando(a).date() >= oggi}


def main():
    args = [a for a in sys.argv[1:] if a != '--forza']
    if len(args) != 2:
        sys.exit(__doc__)
    oggi = date.fromisoformat(args[1])
    conf = json.loads((QUI / 'materie.json').read_text(encoding='utf-8'))
    anno_di = {m: a for a, mm in conf['anni'].items() for m in mm}
    appelli = {m: {} for m in anno_di}
    nuove = []
    for l in leggi(args[0]):
        nome, tipo, doc, date_ = l.split('|')
        nome = conf.get('unisci', {}).get(nome, nome)  # nomi scritti male sul sito -> nome giusto
        if any(nome.startswith(x) for x in conf['ignora']):
            continue
        if nome not in appelli:
            nuove.append(nome)
            appelli[nome] = {}
        for d in date_.split(','):
            p = d.split(' ')
            a = {'data': p[0][:6] + '20' + p[0][6:], 'ora': p[1], 'doc': doc, 'tipo': tipo,
                 'gruppo': p[2] if len(p) > 2 else ''}
            if quando(a).date() < oggi:
                continue
            appelli[nome][(a['data'], a['ora'], tipo, a['gruppo'], doc)] = a

    anni = {}
    for nome, aa in appelli.items():
        ordinati = sorted(aa.values(), key=lambda a: (quando(a), a['gruppo'], a['tipo']))
        anni.setdefault(anno_di.get(nome, '0'), []).append(
            {'materia': nome, 'appelli': [{k: v for k, v in a.items() if v or k == 'doc'} for a in ordinati]})
    out = {'anno_accademico': conf['anno_accademico'], 'aggiornato': oggi.isoformat(),
           'anni': {a: sorted(anni[a], key=lambda m: m['materia']) for a in sorted(anni)}}

    vecchio = json.loads(USCITA.read_text(encoding='utf-8'))
    prima, dopo = piatti(vecchio, oggi), piatti(out, oggi)
    for x in sorted(dopo - prima):
        print('+', ' | '.join(x))
    for x in sorted(prima - dopo):
        print('-', ' | '.join(x))
    if nuove:
        print('MATERIE MAI VISTE (messe in "Altro"):', ', '.join(nuove))
    print('SENZA DATE:', '; '.join(f"{a}: {m['materia']}" for a in out['anni'] for m in out['anni'][a] if not m['appelli']) or 'nessuna')
    print(f'Appelli futuri: prima {len(prima)}, ora {len(dopo)}')
    if len(dopo) < 0.6 * len(prima) and '--forza' not in sys.argv:
        sys.exit('ERRORE: troppi appelli spariti, lettura sospetta. Non ho toccato nulla.')
    if prima == dopo:
        print('NESSUNA NOVITA: appelli.json resta com\'e\'.')
        return
    USCITA.write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('AGGIORNATO appelli.json')


if __name__ == '__main__':
    main()
