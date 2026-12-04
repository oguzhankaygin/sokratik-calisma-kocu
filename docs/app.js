import { hedefler, seviyeler, sureler, planUret, promptUret, projeTalimatlari } from './lib/koc.js';
import { sablonlar } from './lib/sablonlar.js';
import { raporOku } from './lib/rapor.js';
import { testKonulari, testPuanla, kayitOku } from './lib/olcme.js';
import { kodDilleri, izlemeAdimi, koduKontrolEt, kodPromptUret, kodRaporOku } from './lib/kod.js';
import { gunlukOturumuOku, haftalikOzet, gunlukYedekle,
  gunlukYedegiOku, gunlukMarkdown, kavramDurumMetni } from './lib/gunluk.js';

const bul = id => document.getElementById(id);
const deger = id => bul(id).value;
const bildir = (id, mesaj) => { bul(id).textContent = mesaj; };

function oge(etiket, metin) {
  const eleman = document.createElement(etiket);
  if (metin !== undefined) eleman.textContent = metin;
  return eleman;
}

function secenekleriDoldur(id, secenekler) {
  for (const [deger, metin] of secenekler) {
    const secenek = oge('option', metin);
    secenek.value = deger;
    bul(id).append(secenek);
  }
}

function liste(etiket, metinler) {
  const eleman = oge(etiket);
  eleman.append(...metinler.map(metin => oge('li', metin)));
  return eleman;
}

const sekmeler = [...bul('sekmeler').querySelectorAll('[role=tab]')];

function sekmeAc(sekme) {
  for (const dugme of sekmeler) {
    const secili = dugme === sekme;
    dugme.setAttribute('aria-selected', String(secili));
    dugme.tabIndex = secili ? 0 : -1;
    bul(dugme.getAttribute('aria-controls')).hidden = !secili;
  }
  sekme.focus();
}

sekmeler.forEach((sekme, i) => {
  sekme.addEventListener('click', () => sekmeAc(sekme));
  sekme.addEventListener('keydown', olay => {
    const hedef = {
      ArrowRight: (i + 1) % sekmeler.length,
      ArrowLeft: (i + sekmeler.length - 1) % sekmeler.length,
      Home: 0,
      End: sekmeler.length - 1,
    };
    if (!Object.hasOwn(hedef, olay.key)) return;
    olay.preventDefault();
    sekmeAc(sekmeler[hedef[olay.key]]);
  });
});

secenekleriDoldur('seviye', seviyeler.map(ad => [ad, ad]));
secenekleriDoldur('hedef', Object.entries(hedefler).map(([id, [ad]]) => [id, ad]));
secenekleriDoldur('sure', sureler.map(sure => [sure, `${sure} dakika`]));
secenekleriDoldur('sablon', [['', 'Şablonsuz'], ...sablonlar.map(([ad]) => [ad, ad])]);
secenekleriDoldur('test-konu', testKonulari);

bul('sablon').addEventListener('change', () => {
  const sablon = sablonlar.find(([ad]) => ad === deger('sablon'));
  bul('sablon-bilgi').hidden = !sablon;
  bildir('sablon-bilgi', sablon ? `${sablon[1]} ${sablon[2]}` : '');
});

function oturumGirdisi() {
  return {
    konu: deger('konu'),
    seviye: deger('seviye'),
    hedef: deger('hedef'),
    sure: Number(deger('sure')),
    alan: deger('sablon'),
    not: deger('not'),
  };
}

function sonucGoster(id, ...icerik) {
  const bolum = bul(id);
  bolum.replaceChildren(...icerik);
  bolum.hidden = false;
  bolum.focus();
}

async function panoyaKopyala(id, durum, kopyalandi, elle) {
  const alan = bul(id);
  try {
    await navigator.clipboard.writeText(alan.value);
    bildir(durum, kopyalandi);
  } catch {
    alan.focus();
    alan.select();
    bildir(durum, elle);
  }
}

function promptKopyala(claudeAc = false) {
  const sonEk = claudeAc ? ' Claude sekmesi açılmazsa aşağıdaki bağlantıyı kullan.' : '';
  return panoyaKopyala('prompt', 'oturum-durum', 'Metin panoya kopyalandı.' + sonEk,
    'Metni seçip elle kopyalayabilirsin.' + sonEk);
}

bul('kurucu').addEventListener('submit', olay => {
  olay.preventDefault();
  const girdi = oturumGirdisi();
  try {
    if (olay.submitter?.value === 'prompt') {
      bul('prompt').value = promptUret(girdi);
      bul('prompt-kutu').hidden = false;
      // İki işlem de tıklama bağlamında ve herhangi bir await öncesinde başlar.
      void promptKopyala(true);
      window.open('https://claude.ai/new', '_blank', 'noopener,noreferrer');
    } else {
      const { konu, bloklar, sorular, feynman } = planUret(girdi);
      bildir('oturum-durum', '');
      sonucGoster('plan', oge('h2', 'Çevrimdışı çalışma planı'), oge('p', konu),
        liste('ol', bloklar.map(([sure, ad]) => `${sure} dk · ${ad}`)),
        oge('h3', 'Kendine sor'), liste('ul', sorular),
        oge('h3', 'Feynman tekniği'), liste('ol', feynman));
    }
  } catch (hata) {
    bildir('oturum-durum', hata.message);
  }
});

bul('prompt-kopyala').addEventListener('click', () => void promptKopyala());
bul('proje-metin').value = projeTalimatlari();
bul('proje-kopyala').addEventListener('click', () => void panoyaKopyala(
  'proje-metin', 'proje-durum', 'Proje talimatı kopyalandı.', 'Talimatı seçip elle kopyalayabilirsin.',
));

bul('rapor-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const { ozet, sonrakiAdim, alintilar, dogrulanmayan } = raporOku(deger('rapor-metin'), deger('not'));
    sonucGoster('rapor-sonuc', oge('h2', 'Öğrendiklerim'), oge('p', ozet),
      oge('h3', 'Sonraki adım'), oge('p', sonrakiAdim),
      oge('h3', 'Ders notundan doğrulanan alıntılar'),
      alintilar.length ? liste('ul', alintilar) : oge('p', 'Doğrulanan alıntı yok.'));
    bildir('rapor-durum', dogrulanmayan ? `${dogrulanmayan} alıntı ders notunda bulunamadı ve gösterilmedi.` : '');
  } catch (hata) {
    bul('rapor-sonuc').hidden = true;
    bildir('rapor-durum', hata.message);
  }
});

const kayitAnahtari = 'sokratik-koc-skor-v1';
let skorlar = {};
let acikTest;
let istek = 0;

try {
  const kayit = localStorage.getItem(kayitAnahtari);
  bul('sakla').checked = kayit !== null;
  skorlar = kayitOku(kayit);
} catch {
  bildir('test-durum', 'Tarayıcı kaydı kullanılamıyor. Skorlar bu sayfada gösterilecek.');
}

function kaydiGuncelle() {
  try {
    if (bul('sakla').checked) localStorage.setItem(kayitAnahtari, JSON.stringify(skorlar));
    else localStorage.removeItem(kayitAnahtari);
    return true;
  } catch {
    bildir('test-durum', 'Tarayıcı kaydı değiştirilemedi. Sayfadaki skorlar kullanılabilir.');
    return false;
  }
}

function skorGoster() {
  const { on, son } = skorlar[deger('test-konu')] ?? {};
  const kazanım = son - on;
  bildir('skor', son !== undefined
    ? `Ön test ${on}/10 · Son test ${son}/10 · Kazanım ${kazanım > 0 ? '+' : ''}${kazanım} puan`
    : on !== undefined ? `Ön test ${on}/10 · Son test bekleniyor` : '');
  bildir('teste-basla', son !== undefined ? 'Açıklamaları göster' : on !== undefined ? 'Son teste başla' : 'Ön teste başla');
  bul('teste-basla').disabled = Boolean(acikTest);
  bul('konuyla-calis').hidden = on === undefined || son !== undefined;
}

function testiKapat() {
  istek++;
  acikTest = undefined;
  bul('test-form').hidden = true;
  bul('sorular').replaceChildren();
  bul('aciklamalar').hidden = true;
  bul('aciklamalar').replaceChildren();
}

bul('sakla').addEventListener('change', () => {
  if (kaydiGuncelle()) bildir('test-durum', bul('sakla').checked ? 'Skor kaydı açık.' : 'Tarayıcıdaki skor kaydı kaldırıldı.');
});
bul('sil').addEventListener('click', () => {
  skorlar = {};
  bul('sakla').checked = false;
  testiKapat();
  if (kaydiGuncelle()) bildir('test-durum', 'Tüm skorlar temizlendi.');
  skorGoster();
});
bul('test-konu').addEventListener('change', () => {
  testiKapat();
  bildir('test-durum', '');
  skorGoster();
});

bul('konuyla-calis').addEventListener('click', () => {
  const [id, konu] = testKonulari.find(([id]) => id === deger('test-konu'));
  bul('konu').value = konu;
  bul('sablon').value = id === 'turev' ? 'Matematik / Kalkülüs' : 'Veri Yapıları';
  bul('sablon').dispatchEvent(new Event('change'));
  sekmeAc(bul('sekme-oturum'));
  bul('konu').focus();
});

function sorulariGoster(sorular, asama) {
  bildir('test-baslik', asama === 'on' ? 'Ön test' : 'Son test');
  bul('sorular').replaceChildren(...sorular.map(({ soru, secenekler }, i) => {
    const grup = oge('fieldset');
    grup.append(oge('legend', `${i + 1}. ${soru}`));
    secenekler.forEach((secenek, j) => {
      const etiket = oge('label');
      etiket.className = 'onay';
      const radyo = oge('input');
      radyo.type = 'radio';
      radyo.required = true;
      radyo.name = `soru-${i}`;
      radyo.value = j;
      etiket.append(radyo, oge('span', secenek));
      grup.append(etiket);
    });
    return grup;
  }));
  bul('test-form').hidden = false;
  bul('test-baslik').focus();
}

function aciklamalariGoster(veri) {
  const bolum = bul('aciklamalar');
  bolum.replaceChildren(...[['on', 'Ön test'], ['son', 'Son test']].map(([asama, ad]) => {
    const kutu = oge('details');
    kutu.append(oge('summary', `${ad} açıklamaları`),
      liste('ol', veri[asama].map(({ soru, aciklama, secenekler, dogru }) =>
        `${soru} Doğru yanıt: ${secenekler[dogru]}. ${aciklama}`)));
    return kutu;
  }));
  bolum.hidden = false;
}

bul('teste-basla').addEventListener('click', async () => {
  const id = deger('test-konu');
  const sira = ++istek;
  bul('teste-basla').disabled = true;
  bildir('test-durum', 'Sorular yükleniyor.');
  try {
    const yanit = await fetch(new URL(`./degerlendirme/${id}.json`, import.meta.url));
    if (!yanit.ok) throw new Error('Sorular yüklenemedi.');
    const veri = await yanit.json();
    if (sira !== istek) return;
    bildir('test-durum', '');
    if (skorlar[id]?.son !== undefined) {
      aciklamalariGoster(veri);
      bul('aciklamalar').querySelector('summary').focus();
    } else {
      const asama = skorlar[id] ? 'son' : 'on';
      acikTest = { id, asama, veri };
      sorulariGoster(veri[asama], asama);
    }
  } catch {
    if (sira === istek) bildir('test-durum', 'Sorular yüklenemedi. Sayfayı bağlantı varken açıp tekrar dene.');
  } finally {
    if (sira === istek) skorGoster();
  }
});

bul('test-form').addEventListener('submit', olay => {
  olay.preventDefault();
  if (!acikTest) return;
  const { id, asama, veri } = acikTest;
  const form = new FormData(olay.currentTarget);
  const yanitlar = veri[asama].map((_, i) => form.has(`soru-${i}`) ? Number(form.get(`soru-${i}`)) : NaN);
  try {
    const puan = testPuanla(veri[asama], yanitlar);
    skorlar[id] = { ...skorlar[id], [asama]: puan };
    testiKapat();
    skorGoster();
    if (kaydiGuncelle()) bildir('test-durum', asama === 'on'
      ? 'Ön test tamamlandı. Aynı konuda çalıştıktan sonra son testi çöz.'
      : 'Son test tamamlandı. İki testin açıklamalarını inceleyebilirsin.');
    if (asama === 'son') aciklamalariGoster(veri);
    bul(asama === 'on' ? 'konuyla-calis' : 'teste-basla').focus();
  } catch (hata) {
    bildir('test-durum', hata.message);
  }
});

skorGoster();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('./sw.js', import.meta.url)).catch(() => {
    // Açık sayfadaki çalışma planı önbellek kurulmasa da çalışır.
  });
}

secenekleriDoldur('kod-dil', kodDilleri.map(dil => [dil, dil]));
let kodRaporu;
function kodGirdisi() {
  return {
    dil: deger('kod-dil'), seviye: Number(deger('kod-seviye')), problem: deger('kod-problem'),
    kod: deger('kod-kaynak'), deneme: deger('kod-deneme'), hata: deger('kod-hata'),
  };
}

function kodPromptKopyala() {
  return panoyaKopyala('kod-prompt', 'kod-durum', 'Metin kopyalandı. Claude sohbetine yapıştır.',
    'Metin seçildi. Elle kopyalayıp Claude sohbetine yapıştırabilirsin.');
}

bul('kod-prompt-kopyala').addEventListener('click', () => void kodPromptKopyala());
bul('kod-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const girdi = kodGirdisi();
  try {
    if (olay.submitter?.value === 'prompt') {
      bul('kod-prompt').value = kodPromptUret(girdi);
      bul('kod-prompt-kutu').hidden = false;
      void kodPromptKopyala();
      window.open('https://claude.ai/new', '_blank', 'noopener,noreferrer');
    } else {
      if (!girdi.kod.trim() || girdi.kod.length > 20_000) {
        throw new Error('İncelemek için en fazla 20.000 karakterlik kendi kodunu yaz.');
      }
      const bulgular = koduKontrolEt(girdi.kod, girdi.dil, girdi.hata);
      sonucGoster('kod-sonuc', oge('h3', 'Çevrimdışı kontrol listesi'),
        bulgular.length ? liste('ul', bulgular.map(({ satir, soru }) => `${satir ? `Satır ${satir}` : 'Hata mesajı'} · ${soru}`)) :
          oge('p', 'Kontrol listesi bu örnekte bir eşleşme bulmadı.'),
        oge('h3', 'İzleme tablosu'), oge('p', izlemeAdimi));
      bildir('kod-durum', `${bulgular.length} yönlendirici soru bulundu.`);
    }
  } catch (hata) {
    bildir('kod-durum', hata.message);
  }
});

function gunlukBaglamiGoster() {
  const { dil, seviye } = kodGirdisi();
  const sayi = kodRaporu?.kavramlar.length ?? 0;
  bildir('gunluk-baglam', `${dil} · İpucu seviyesi ${seviye}${sayi ? ` · Rapordan ${sayi} kavram eklenecek` : ''}`);
}

function raporuKapat() {
  kodRaporu = undefined;
  bul('kod-rapor-sonuc').hidden = true;
  bul('kod-rapor-sonuc').replaceChildren();
  bildir('kod-rapor-durum', '');
  gunlukBaglamiGoster();
}

bul('kod-form').addEventListener('input', () => {
  bul('kod-sonuc').hidden = true;
  bul('kod-prompt-kutu').hidden = true;
  bul('kod-prompt').value = '';
  bildir('kod-durum', '');
  raporuKapat();
});
bul('kod-rapor-metin').addEventListener('input', raporuKapat);
bul('kod-rapor-form').addEventListener('submit', olay => {
  olay.preventDefault();
  raporuKapat();
  try {
    kodRaporu = kodRaporOku(deger('kod-rapor-metin'), deger('kod-kaynak'));
    const { ozet, sonrakiAdim, kavramlar, bulgular, atilan, gizlenen } = kodRaporu;
    const icerik = [oge('h3', 'Oturum raporu')];
    if (ozet) icerik.push(oge('p', ozet));
    if (sonrakiAdim) icerik.push(oge('h4', 'Sonraki adım'), oge('p', sonrakiAdim));
    if (kavramlar.length) icerik.push(oge('h4', 'Kavramlar'), liste('ul', kavramlar.map(kavramMetni)));
    if (bulgular.length) {
      const liste = oge('ul');
      for (const { satir, soru, alinti } of bulgular) {
        const madde = oge('li', `Satır ${satir} civarı · ${soru}`);
        madde.append(oge('pre', alinti));
        liste.append(madde);
      }
      icerik.push(oge('h4', 'Doğrulanan bulgular'), liste);
    }
    sonucGoster('kod-rapor-sonuc', ...icerik);
    bildir('kod-rapor-durum', `${atilan} öğe atıldı · ${gizlenen} alan gizlendi.` +
      (gizlenen ? ' Claude çözüm kodu yazdı, gizlendi.' : ''));
    gunlukBaglamiGoster();
  } catch (hata) {
    bildir('kod-rapor-durum', hata.message);
  }
});

const gunlukAnahtari = 'sokratik-koc-gunluk-v1';
let gunluk = [];
let yedekIstegi = 0;
try {
  const yedek = localStorage.getItem(gunlukAnahtari);
  if (yedek !== null) {
    gunluk = gunlukYedegiOku(yedek);
    bul('gunluk-sakla').checked = true;
  }
} catch {
  bildir('gunluk-durum', 'Tarayıcıdaki günlük okunamadı. Bu sayfada yeni oturum ekleyebilirsin.');
}

function gunluguSakla() {
  try {
    if (bul('gunluk-sakla').checked) localStorage.setItem(gunlukAnahtari, gunlukYedekle(gunluk));
    else localStorage.removeItem(gunlukAnahtari);
    return true;
  } catch {
    bildir('gunluk-durum', 'Tarayıcı kaydı değiştirilemedi. Günlüğü JSON olarak indirebilirsin.');
    return false;
  }
}

function kavramMetni({ ad, durum }) {
  return `${ad} · ${kavramDurumMetni[durum]}`;
}

function gunluguGoster() {
  const haftalar = haftalikOzet(gunluk);
  bul('gunluk-haftalar').replaceChildren(...(haftalar.length ? haftalar.map((hafta, i) => {
    const { hafta: ad, oturumSayisi, ortalamaIpucu, eksikKavramlar } = hafta;
    const bolum = oge('section');
    const ortalama = ortalamaIpucu.toLocaleString('tr', { maximumFractionDigits: 2 });
    bolum.append(oge('h4', ad), oge('p', `${oturumSayisi} oturum · Ortalama ipucu seviyesi ${ortalama}`));
    if (i && ortalamaIpucu < haftalar[i - 1].ortalamaIpucu) {
      bolum.append(oge('p', 'Önceki kayıtlı haftaya göre daha az ipucu kullanıldı. Benzer görevlerde bu, daha bağımsız çalışmaya işaret edebilir.'));
    }
    if (eksikKavramlar.length) {
      bolum.append(oge('p', 'En sık eksik kalan kavramlar'), liste('ul',
        eksikKavramlar.slice(0, 5).map(({ ad, sayi }) => `${ad} · ${sayi} oturum`)));
    }
    return bolum;
  }) : [oge('p', 'İlk oturumunu eklediğinde haftalık özet burada görünür.')]));
  bul('gunluk-kayitlar').hidden = !gunluk.length;
  bul('gunluk-oturumlar').replaceChildren(...[...gunluk].reverse().map(oturum => {
    const { tarih, dil, konu, seviye, ogrendim, takildigim, kavramlar } = oturum;
    const kayit = oge('details');
    kayit.append(oge('summary', `${tarih} · ${dil} · ${konu}`), oge('p', `İpucu seviyesi ${seviye}`), oge('p', ogrendim));
    if (takildigim.length) kayit.append(oge('p', 'Takıldığım kavramlar'), liste('ul', takildigim));
    if (kavramlar.length) kayit.append(oge('p', 'Rapordaki kavramlar'), liste('ul', kavramlar.map(kavramMetni)));
    return kayit;
  }));
  for (const id of ['gunluk-yedek', 'gunluk-markdown']) bul(id).disabled = !gunluk.length;
}

function yerelTarih() {
  const simdi = new Date();
  const yerel = new Date(+simdi - simdi.getTimezoneOffset() * 60_000);
  return yerel.toISOString().slice(0, 10);
}

bul('gunluk-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const { dil, seviye } = kodGirdisi();
    const oturum = gunlukOturumuOku({
      tarih: yerelTarih(), dil, seviye, konu: deger('gunluk-konu'), ogrendim: deger('gunluk-ogrendim'),
      takildigim: deger('gunluk-takildigim').split('\n').map(ad => ad.trim()).filter(Boolean),
      kavramlar: kodRaporu?.kavramlar ?? [],
    });
    const aday = [...gunluk, oturum];
    gunlukYedekle(aday);
    gunluk = aday;
    olay.currentTarget.reset();
    gunluguGoster();
    if (gunluguSakla()) bildir('gunluk-durum', 'Oturum günlüğe eklendi.');
  } catch (hata) {
    bildir('gunluk-durum', hata.message);
  }
});
bul('gunluk-sakla').addEventListener('change', () => {
  if (gunluguSakla()) bildir('gunluk-durum', bul('gunluk-sakla').checked
    ? 'Günlük bu tarayıcıya kaydediliyor.' : 'Günlüğün tarayıcıdaki kalıcı kaydı kaldırıldı.');
});
bul('gunluk-sil').addEventListener('click', () => {
  yedekIstegi++;
  gunluk = [];
  bul('gunluk-sakla').checked = false;
  bul('gunluk-form').reset();
  bul('gunluk-yukle').value = '';
  gunluguGoster();
  if (gunluguSakla()) bildir('gunluk-durum', 'Günlük verileri silindi.');
});

function gunlukIndir(metin, tur, ad) {
  const adres = URL.createObjectURL(new Blob([metin], { type: tur }));
  const baglanti = oge('a');
  baglanti.download = ad;
  baglanti.href = adres;
  baglanti.click();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
}
bul('gunluk-yedek').addEventListener('click', () =>
  gunlukIndir(gunlukYedekle(gunluk), 'application/json', 'kod-mentoru-gunluk.json'));
bul('gunluk-markdown').addEventListener('click', () =>
  gunlukIndir(gunlukMarkdown(gunluk), 'text/markdown;charset=utf-8', 'kod-mentoru-gunluk.md'));

bul('gunluk-yukle').addEventListener('change', async olay => {
  const alan = olay.currentTarget;
  const dosya = alan.files[0];
  if (!dosya) return;
  const istek = ++yedekIstegi;
  alan.value = '';
  try {
    if (dosya.size > 24_000_000) throw new Error('Yedek dosyası boyut sınırını aşıyor.');
    const yeni = gunlukYedegiOku(await dosya.text());
    if (istek !== yedekIstegi) return;
    const gorulen = new Set(gunluk.map(oturum => JSON.stringify(oturum)));
    const aday = [...gunluk];
    for (const oturum of yeni) {
      const anahtar = JSON.stringify(oturum);
      if (gorulen.has(anahtar)) continue;
      gorulen.add(anahtar);
      aday.push(oturum);
    }
    gunlukYedekle(aday);
    const eklenen = aday.length - gunluk.length;
    gunluk = aday;
    gunluguGoster();
    if (gunluguSakla()) bildir('gunluk-durum', `Yedekten ${eklenen} yeni oturum eklendi.`);
  } catch (hata) {
    if (istek === yedekIstegi) bildir('gunluk-durum', hata.message);
  }
});

gunlukBaglamiGoster();
gunluguGoster();
