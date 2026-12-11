const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { diffArrays } = require('diff');

const PORT = 8766;
const AYAR_DOSYASI = path.join(app.getPath('userData'), 'ayarlar.json');
const VARSAYILAN_KLASOR = path.join(os.homedir(), 'Documents', 'KodPaketleri');
let ayarlar = { veriKlasoru: '', webTest: 'http://127.0.0.1:8765' };
let VERI_KLASORU = '';
let WEBTEST = ayarlar.webTest;

function ayarlariOku() {
  if (fs.existsSync(AYAR_DOSYASI)) {
    try {
      ayarlar = Object.assign(ayarlar, JSON.parse(fs.readFileSync(AYAR_DOSYASI, 'utf8')));
    } catch (hata) {
    }
  }
  VERI_KLASORU = ayarlar.veriKlasoru;
  WEBTEST = ayarlar.webTest;
}

function ayarlariYaz() {
  fs.mkdirSync(path.dirname(AYAR_DOSYASI), { recursive: true });
  fs.writeFileSync(AYAR_DOSYASI, JSON.stringify(ayarlar, null, 2), 'utf8');
}

function klasorHazirla(klasor) {
  fs.mkdirSync(path.join(klasor, 'packages'), { recursive: true });
  const liste = path.join(klasor, 'packages', 'index.json');
  if (!fs.existsSync(liste)) {
    fs.writeFileSync(liste, '[]', 'utf8');
  }
}

async function klasorSec(pencere) {
  const sonuc = await dialog.showOpenDialog(pencere || null, {
    title: 'Kod değişiklik paketlerinin tutulacağı klasörü seçin',
    defaultPath: VERI_KLASORU || VARSAYILAN_KLASOR,
    properties: ['openDirectory', 'createDirectory']
  });
  if (sonuc.canceled || !sonuc.filePaths.length) {
    return false;
  }
  ayarlar.veriKlasoru = sonuc.filePaths[0];
  VERI_KLASORU = ayarlar.veriKlasoru;
  klasorHazirla(VERI_KLASORU);
  ayarlariYaz();
  return true;
}
const onemsiz = /^[\s{}()\[\];,]*$/;

const turler = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function paketYolu(paketId) {
  const temiz = String(paketId).replace(/[^a-zA-Z0-9_\-]/g, '');
  return path.join(VERI_KLASORU, 'packages', temiz, 'package.json');
}

function paketOku(paketId) {
  return JSON.parse(fs.readFileSync(paketYolu(paketId), 'utf8'));
}

function eklenenSatirlar(eski, yeni) {
  const sonuc = [];
  const parcalar = diffArrays((eski || '').split('\n'), yeni.split('\n'));
  for (const parca of parcalar) {
    if (parca.added) {
      for (const satir of parca.value) {
        const t = satir.trim();
        if (t.length >= 3 && !onemsiz.test(t)) {
          sonuc.push(t);
        }
      }
    }
  }
  return sonuc;
}

function dosyaKontrol(kok, dosya) {
  const yol = path.join(kok, dosya.path.split('/').join(path.sep));
  if (!fs.existsSync(yol)) {
    return { durum: 'miss', eksik: 0 };
  }
  const metin = fs.readFileSync(yol, 'utf8').replace(/^﻿/, '');
  const yerel = new Set(metin.split(/\r?\n/).map(x => x.trim()));
  const eksik = eklenenSatirlar(dosya.original, dosya.proposed).filter(x => !yerel.has(x));
  return { durum: eksik.length ? 'no' : 'yes', eksik: eksik.length };
}

function projeDosyasi() {
  return path.join(VERI_KLASORU, 'kdp-ayarlar.json');
}

function paketListesi() {
  const liste = path.join(VERI_KLASORU, 'packages', 'index.json');
  if (!fs.existsSync(liste)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(liste, 'utf8'));
  } catch (hata) {
    return [];
  }
}

function projeleriOku() {
  let veri = { projeler: [], gizli: [] };
  if (fs.existsSync(projeDosyasi())) {
    try {
      veri = Object.assign(veri, JSON.parse(fs.readFileSync(projeDosyasi(), 'utf8')));
    } catch (hata) {
    }
  }
  const adlar = new Set(veri.projeler.map(p => p.ad));
  for (const kayit of paketListesi()) {
    if (!kayit.project || adlar.has(kayit.project) || veri.gizli.includes(kayit.project)) {
      continue;
    }
    let paket = {};
    try {
      paket = paketOku(kayit.id);
    } catch (hata) {
    }
    veri.projeler.push({ ad: kayit.project, yol: paket.projectPath || '', ortamlar: paket.environments || {} });
    adlar.add(kayit.project);
  }
  return veri;
}

function projeleriYaz(veri) {
  const temiz = {
    projeler: (veri.projeler || []).filter(p => p && String(p.ad || '').trim()).map(p => ({
      ad: String(p.ad).trim(),
      yol: String(p.yol || '').trim(),
      ortamlar: {
        live: String((p.ortamlar || {}).live || '').trim(),
        test: String((p.ortamlar || {}).test || '').trim(),
        local: String((p.ortamlar || {}).local || '').trim()
      }
    })),
    gizli: Array.isArray(veri.gizli) ? veri.gizli : []
  };
  fs.writeFileSync(projeDosyasi(), JSON.stringify(temiz, null, 2), 'utf8');
  return temiz;
}

function projeKontrol(paketId) {
  const paket = paketOku(paketId);
  const proje = projeleriOku().projeler.find(p => p.ad === paket.project);
  const kok = (proje && proje.yol) || paket.projectPath || '';
  if (!kok || !fs.existsSync(kok)) {
    return { error: 'Paketteki proje klasörü bulunamadı: ' + (kok || '(belirtilmemiş)') };
  }
  const simdi = new Date();
  const sonuc = {
    time: simdi.toLocaleString('sv-SE').slice(0, 16),
    files: {},
    history: {}
  };
  paket.files.forEach((dosya, i) => {
    sonuc.files[String(i)] = dosyaKontrol(kok, dosya);
  });
  (paket.history || []).forEach((h, i) => {
    h.files.forEach((dosya, j) => {
      sonuc.history[i + ':' + j] = dosyaKontrol(kok, dosya);
    });
  });
  return sonuc;
}

function kosuKaydet(paketId, kosu) {
  const paket = paketOku(paketId);
  let kosular = (paket.webtest.runs || []).filter(k => k.id !== kosu.id);
  kosular.unshift(kosu);
  paket.webtest.runs = kosular.slice(0, 20);
  fs.writeFileSync(paketYolu(paketId), JSON.stringify(paket), 'utf8');
}

function jsonYaz(res, veri, kod) {
  const govde = Buffer.from(JSON.stringify(veri), 'utf8');
  res.writeHead(kod || 200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': govde.length, 'Cache-Control': 'no-store' });
  res.end(govde);
}

function govdeOku(req) {
  return new Promise(resolve => {
    const parcalar = [];
    req.on('data', p => parcalar.push(p));
    req.on('end', () => resolve(Buffer.concat(parcalar)));
  });
}

async function webTestIlet(res, yol, yontem, govde) {
  try {
    const cevap = await fetch(WEBTEST + yol, {
      method: yontem,
      headers: { 'Content-Type': 'application/json' },
      body: yontem === 'POST' ? govde : undefined
    });
    const veri = Buffer.from(await cevap.arrayBuffer());
    res.writeHead(cevap.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(veri);
  } catch (hata) {
    jsonYaz(res, { error: 'Web Test uygulamasına ulaşılamadı. Açık olduğundan emin olun.' }, 502);
  }
}

function dosyaGonder(res, adresYolu) {
  let goreli = decodeURIComponent(adresYolu);
  if (goreli === '/' || goreli === '') {
    goreli = '/index.html';
  }
  let tam = path.normalize(path.join(VERI_KLASORU, goreli));
  if (goreli === '/index.html' && !fs.existsSync(tam)) {
    tam = path.join(__dirname, 'index.html');
  } else if (!tam.startsWith(VERI_KLASORU)) {
    res.writeHead(404);
    res.end('Bulunamadı');
    return;
  }
  if (!fs.existsSync(tam) || fs.statSync(tam).isDirectory()) {
    res.writeHead(404);
    res.end('Bulunamadı');
    return;
  }
  const tur = turler[path.extname(tam).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': tur, 'Cache-Control': 'no-store' });
  fs.createReadStream(tam).pipe(res);
}

function sunucuBaslat() {
  return new Promise((resolve, reject) => {
    const sunucu = http.createServer(async (req, res) => {
      const adres = new URL(req.url, 'http://127.0.0.1');
      try {
        if (adres.pathname === '/api/settings' && req.method === 'POST') {
          const veri = JSON.parse((await govdeOku(req)).toString('utf8') || '{}');
          if (veri.webTest) {
            ayarlar.webTest = String(veri.webTest).trim().replace(/\/+$/, '');
            WEBTEST = ayarlar.webTest;
            ayarlariYaz();
          }
          jsonYaz(res, { veriKlasoru: VERI_KLASORU, webTest: WEBTEST });
          return;
        }
        if (adres.pathname === '/api/settings') {
          jsonYaz(res, { veriKlasoru: VERI_KLASORU, webTest: WEBTEST, surum: app.getVersion() });
          return;
        }
        if (adres.pathname === '/api/projects' && req.method === 'POST') {
          const veri = JSON.parse((await govdeOku(req)).toString('utf8') || '{}');
          jsonYaz(res, projeleriYaz(veri));
          return;
        }
        if (adres.pathname === '/api/projects') {
          jsonYaz(res, projeleriOku());
          return;
        }
        if (adres.pathname === '/api/pick-dir' && req.method === 'POST') {
          const sonuc = await dialog.showOpenDialog(BrowserWindow.getAllWindows()[0], {
            title: 'Proje klasörünü seçin',
            properties: ['openDirectory']
          });
          jsonYaz(res, { yol: sonuc.canceled || !sonuc.filePaths.length ? '' : sonuc.filePaths[0] });
          return;
        }
        if (adres.pathname === '/api/choose-folder' && req.method === 'POST') {
          const secildi = await klasorSec(BrowserWindow.getAllWindows()[0]);
          jsonYaz(res, { ok: secildi, veriKlasoru: VERI_KLASORU });
          return;
        }
        if (adres.pathname === '/api/check') {
          jsonYaz(res, projeKontrol(adres.searchParams.get('pkg') || ''));
          return;
        }
        if (adres.pathname === '/api/save-run' && req.method === 'POST') {
          const veri = JSON.parse((await govdeOku(req)).toString('utf8') || '{}');
          kosuKaydet(veri.pkg, veri.run);
          jsonYaz(res, { ok: true });
          return;
        }
        if (adres.pathname.startsWith('/api/webtest/')) {
          const hedef = '/api/' + adres.pathname.slice('/api/webtest/'.length) + adres.search;
          const govde = req.method === 'POST' ? await govdeOku(req) : undefined;
          await webTestIlet(res, hedef, req.method, govde);
          return;
        }
        dosyaGonder(res, adres.pathname);
      } catch (hata) {
        jsonYaz(res, { error: String(hata.message || hata) }, 500);
      }
    });
    sunucu.on('error', reject);
    sunucu.listen(PORT, '127.0.0.1', () => resolve(sunucu));
  });
}

function pencereAc() {
  const pencere = new BrowserWindow({
    width: 1500,
    height: 950,
    title: 'Kod Değişiklik Paketleri',
    icon: path.join(__dirname, 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  pencere.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  pencere.loadURL('http://127.0.0.1:' + PORT + '/');
}

const tekKopya = app.requestSingleInstanceLock();
if (!tekKopya) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const pencere = BrowserWindow.getAllWindows()[0];
    if (pencere) {
      if (pencere.isMinimized()) {
        pencere.restore();
      }
      pencere.focus();
    }
  });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    app.setAppUserModelId('com.emiracik.kodpaketleri');
    ayarlariOku();
    if (!VERI_KLASORU || !fs.existsSync(VERI_KLASORU)) {
      if (fs.existsSync(path.join(VARSAYILAN_KLASOR, 'packages'))) {
        ayarlar.veriKlasoru = VARSAYILAN_KLASOR;
        VERI_KLASORU = VARSAYILAN_KLASOR;
        ayarlariYaz();
      } else {
        await dialog.showMessageBox({
          type: 'info',
          title: 'Kod Değişiklik Paketleri',
          message: 'Paketlerin tutulacağı klasörü seçin.',
          detail: 'Claude önerdiği kod değişikliklerini projenize değil, bu klasöre yazar. Uygulama da paketleri buradan okur.'
        });
        const secildi = await klasorSec(null);
        if (!secildi) {
          app.quit();
          return;
        }
      }
    }
    klasorHazirla(VERI_KLASORU);
    try {
      await sunucuBaslat();
    } catch (hata) {
      dialog.showErrorBox('Kod Değişiklik Paketleri', PORT + ' portu kullanımda. Uygulama zaten açıksa ya da bu portu başka bir program kullanıyorsa onu kapatıp tekrar deneyin.');
      app.quit();
      return;
    }
    pencereAc();
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
