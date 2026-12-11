import json, os, re, difflib, datetime

onemsiz = re.compile(r'^[\s{}()\[\];,]*$')


def oku(yol):
    with open(yol, encoding='utf-8-sig') as f:
        return f.read().replace('\r\n', '\n')


def degistir(metin, eski, yeni):
    adet = metin.count(eski)
    if adet != 1:
        raise ValueError('Değiştirilecek metin %d kez geçiyor, tam 1 olmalı: %r' % (adet, eski[:80]))
    return metin.replace(eski, yeni)


class Paket:
    def __init__(self, paket_id, baslik, proje_adi, proje_yolu, ozet='', ortamlar=None):
        self.paket_id = paket_id
        self.baslik = baslik
        self.proje_adi = proje_adi
        self.proje_yolu = proje_yolu
        self.ozet = ozet
        self.ortamlar = ortamlar or {'live': '', 'test': '', 'local': ''}
        self.dosyalar = []
        self.sorular = []
        self.onizleme_html = None

    def ekle(self, yol, orijinal, onerilen, not_metni=''):
        self.dosyalar.append({
            'path': yol,
            'status': 'added' if orijinal is None else 'modified',
            'note': not_metni,
            'original': orijinal or '',
            'proposed': onerilen
        })

    def soru(self, metin):
        self.sorular.append(metin)

    def kaydet(self, cikis_klasoru, degisiklik_basligi='', degisiklik_notu='', yerel_proje_kopyasi=None):
        klasor = os.path.join(cikis_klasoru, 'packages', self.paket_id)
        os.makedirs(klasor, exist_ok=True)
        yol = os.path.join(klasor, 'package.json')
        eski = None
        if os.path.exists(yol):
            with open(yol, encoding='utf-8') as f:
                eski = json.load(f)
        paket = {
            'id': self.paket_id,
            'title': self.baslik,
            'project': self.proje_adi,
            'projectPath': self.proje_yolu,
            'date': datetime.date.today().isoformat(),
            'status': 'Öneri, projeye uygulanmadı',
            'summary': self.ozet,
            'environments': self.ortamlar,
            'open_questions': self.sorular,
            'files': self.dosyalar,
            'history': [],
            'webtest': {'group': self.paket_id, 'tests': [], 'runs': []}
        }
        if self.onizleme_html:
            paket['preview_html'] = self.onizleme_html
        if eski:
            paket['history'] = eski.get('history', [])
            paket['webtest'] = eski.get('webtest', paket['webtest'])
            onceki = {d['path']: d['proposed'] for d in eski.get('files', [])}
            degisenler = []
            for d in self.dosyalar:
                once = onceki.get(d['path'], d['original'])
                if once != d['proposed']:
                    degisenler.append({'path': d['path'], 'status': 'modified', 'original': once, 'proposed': d['proposed']})
            if degisenler:
                paket['history'].insert(0, {
                    'time': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
                    'title': degisiklik_basligi or 'Güncelleme',
                    'note': degisiklik_notu,
                    'files': degisenler
                })
        if yerel_proje_kopyasi:
            paket['projectCheck'] = proje_kontrol(paket, yerel_proje_kopyasi)
        with open(yol, 'w', encoding='utf-8') as f:
            json.dump(paket, f, ensure_ascii=False)
        liste_yolu = os.path.join(cikis_klasoru, 'packages', 'index.json')
        liste = []
        if os.path.exists(liste_yolu):
            with open(liste_yolu, encoding='utf-8') as f:
                liste = json.load(f)
        liste = [x for x in liste if x['id'] != self.paket_id]
        liste.insert(0, {'id': self.paket_id, 'title': self.baslik, 'project': self.proje_adi,
                         'date': paket['date'], 'path': 'packages/%s/package.json' % self.paket_id})
        with open(liste_yolu, 'w', encoding='utf-8') as f:
            json.dump(liste, f, ensure_ascii=False, indent=1)
        return yol


def eklenen_satirlar(eski, yeni):
    a = (eski or '').split('\n')
    b = yeni.split('\n')
    sonuc = []
    for op, a1, a2, b1, b2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op in ('replace', 'insert'):
            for satir in b[b1:b2]:
                t = satir.strip()
                if len(t) >= 3 and not onemsiz.match(t):
                    sonuc.append(t)
    return sonuc


def dosya_kontrol(kok, dosya):
    yol = os.path.join(kok, dosya['path'])
    if not os.path.exists(yol):
        return {'durum': 'miss', 'eksik': 0}
    yerel = set(x.strip() for x in oku(yol).split('\n'))
    eksik = [x for x in eklenen_satirlar(dosya.get('original'), dosya['proposed']) if x not in yerel]
    return {'durum': 'no' if eksik else 'yes', 'eksik': len(eksik)}


def proje_kontrol(paket, kok):
    sonuc = {'time': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'), 'files': {}, 'history': {}}
    for i, d in enumerate(paket['files']):
        sonuc['files'][str(i)] = dosya_kontrol(kok, d)
    for i, h in enumerate(paket.get('history', [])):
        for j, d in enumerate(h['files']):
            sonuc['history']['%d:%d' % (i, j)] = dosya_kontrol(kok, d)
    return sonuc
