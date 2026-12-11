import { kayitSiniri, kayitSeviyeleri, soruKagidi, cevapKarsilastir, kayitMarkdown, kayitPromptUret } from './lib/kayit.js';
import { hedefler, seviyeler, sureler, planUret, promptUret, projeTalimatlari } from './lib/koc.js';
import { sablonlar } from './lib/sablonlar.js';
import { raporOku } from './lib/rapor.js';
import { testKonulari, testPuanla, kayitOku } from './lib/olcme.js';
import { kodDilleri, izlemeAdimi, koduKontrolEt, kodPromptUret, kodRaporOku } from './lib/kod.js';
import { gunlukOturumuOku, haftalikOzet, gunlukYedekle,
  gunlukYedegiOku, gunlukMarkdown, kavramDurumMetni } from './lib/gunluk.js';

import { ilerlemeKaynaklari, ilerlemeYedekSiniri, ilerlemeAnahtari, ilerlemeBirlestir,
  ilerlemeYedekle, ilerlemeYedegiOku, ilerlemeyiGrupla, kavramOzeti, tekrarPlani,
  ilerlemeMarkdown, testIlerlemeVerisi, ozDegerlendirmeVerisi } from './lib/ilerleme.js';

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

let odakliRaporBaglami;

function raporBaglaminiAyarla(baglam) {
  odakliRaporBaglami = baglam;
  bul('rapor-baglam').hidden = !baglam;
  bildir('rapor-baglam', baglam ? `Açılan odaklı oturumun rapor konusu · ${baglam.konu}` : '');
}

bul('kurucu').addEventListener('input', () => raporBaglaminiAyarla());

function claudeOturumuAc(girdi) {
  bul('prompt').value = promptUret(girdi);
  bul('prompt-kutu').hidden = false;
  // Kopyalama ve sekme açma tıklama bağlamında başlar.
  void promptKopyala(true);
  window.open('https://claude.ai/new', '_blank', 'noopener,noreferrer');
}

bul('kurucu').addEventListener('submit', olay => {
  olay.preventDefault();
  const girdi = oturumGirdisi();
  try {
    if (olay.submitter?.value === 'prompt') {
      claudeOturumuAc(girdi);
      raporBaglaminiAyarla();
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

let sonRaporAdayi;
bul('rapor-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const baglam = odakliRaporBaglami ?? oturumGirdisi();
    const { ozet, sonrakiAdim, alintilar, zayifNoktalar, atilan } = raporOku(deger('rapor-metin'), baglam.not);
    const konu = baglam.konu.trim();
    const kavramlar = zayifNoktalar.map(({ ad }) => ({ ad, yanlis: true }));
    const imza = JSON.stringify([ilerlemeAnahtari(konu), ozet, sonrakiAdim, alintilar, zayifNoktalar]);
    if (sonRaporAdayi?.imza !== imza) {
      sonRaporAdayi = { imza, kayit: ilerlemeAdayi({ konu, kaynak: 'claude', kavramlar, sonrakiAdim }) };
    }
    const icerik = [oge('h2', 'Öğrendiklerim'), oge('p', ozet),
      oge('h3', 'Sonraki adım'), oge('p', sonrakiAdim),
      oge('h3', 'Ders notundan doğrulanan alıntılar'),
      alintilar.length ? liste('ul', alintilar) : oge('p', 'Doğrulanan alıntı yok.')];
    if (zayifNoktalar.length) {
      icerik.push(oge('h3', 'Zayıf noktalar'), liste('ul', zayifNoktalar.map(({ ad, alinti }) => `${ad} · ${alinti}`)));
    }
    if (konu) {
      icerik.push(oge('p', `İlerleme konusu · ${konu}`),
        ilerlemeKaydetDugmesi(sonRaporAdayi.kayit, 'rapor-durum'));
    }
    sonucGoster('rapor-sonuc', ...icerik);
    bildir('rapor-durum', [atilan ? `${atilan} rapor öğesi atıldı.` : '',
      konu ? '' : 'Kaydetmek için yukarıya konuyu yaz ve raporu yeniden göster.'].filter(Boolean).join(' '));
  } catch (hata) {
    bul('rapor-sonuc').hidden = true;
    bildir('rapor-durum', hata.message);
  }
});

const kayitAnahtari = 'sokratik-koc-skor-v1';
let skorlar = {};
const testIlerlemeAdaylari = new Map();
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
  bul('test-tekrar').hidden = son === undefined;
  const adaylar = [...(testIlerlemeAdaylari.get(deger('test-konu'))?.values() ?? [])];
  const eylemler = bul('test-ilerleme-eylemleri');
  eylemler.replaceChildren(...adaylar.map(kayit => ilerlemeKaydetDugmesi(kayit, 'test-durum', ilerlemeKaynaklari[kayit.kaynak])));
  eylemler.hidden = !adaylar.length;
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
  testIlerlemeAdaylari.clear();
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
  raporBaglaminiAyarla();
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
    const kayit = ilerlemeAdayi(testIlerlemeVerisi(veri.konu, asama, puan, veri[asama], yanitlar));
    if (!testIlerlemeAdaylari.has(id)) testIlerlemeAdaylari.set(id, new Map());
    testIlerlemeAdaylari.get(id).set(asama, kayit);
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

bul('test-tekrar').addEventListener('click', () => {
  delete skorlar[deger('test-konu')];
  testiKapat();
  skorGoster();
  kaydiGuncelle();
  bul('teste-basla').click();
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

function dosyaIndir(metin, tur, ad) {
  const adres = URL.createObjectURL(new Blob([metin], { type: tur }));
  const baglanti = oge('a');
  baglanti.download = ad;
  baglanti.href = adres;
  baglanti.click();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
}
bul('gunluk-yedek').addEventListener('click', () =>
  dosyaIndir(gunlukYedekle(gunluk), 'application/json', 'kod-mentoru-gunluk.json'));
bul('gunluk-markdown').addEventListener('click', () =>
  dosyaIndir(gunlukMarkdown(gunluk), 'text/markdown;charset=utf-8', 'kod-mentoru-gunluk.md'));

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

const ilerlemeDeposu = 'sokratik-koc-ilerleme-v1';
let ilerlemeKayitlari = [];
let ilerlemeKimlikleri = new Set();
let ilerlemeGruplari = new Map();
let ilerlemeYuklemeIstegi = 0;

function ilerlemeAdayi(veri) {
  return { id: crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),
    sayi => sayi.toString(16).padStart(2, '0')).join(''), tarih: new Date().toISOString(), ...veri };
}

function ilerlemeKaydetDugmesi(kayit, durum, ad) {
  const dugme = oge('button', ad ? `${ad} sonucunu ilerlemeye kaydet` : 'İlerlemeye kaydet');
  dugme.type = 'button';
  dugme.dataset.ilerlemeKimligi = kayit.id;
  dugme.disabled = ilerlemeKimlikleri.has(kayit.id);
  dugme.addEventListener('click', () => ilerlemeyeEkle(kayit, durum));
  return dugme;
}

function ilerlemeyiSakla(durum, kaydiKaldir = false) {
  try {
    if (kaydiKaldir) localStorage.removeItem(ilerlemeDeposu);
    else if (bul('ilerleme-sakla').checked) localStorage.setItem(ilerlemeDeposu, ilerlemeYedekle(ilerlemeKayitlari));
    return true;
  } catch {
    bildir(durum, 'Tarayıcı kaydı değiştirilemedi. Sayfadaki kayıtları JSON olarak indirebilirsin.');
    return false;
  }
}

function ilerlemeyiGuncelle(kayitlar, konu = deger('ilerleme-konu')) {
  ilerlemeKayitlari = kayitlar;
  ilerlemeKimlikleri = new Set(kayitlar.map(({ id }) => id));
  ilerlemeGruplari = ilerlemeyiGrupla(kayitlar);
  const secim = bul('ilerleme-konu');
  secim.replaceChildren();
  secenekleriDoldur('ilerleme-konu', [...ilerlemeGruplari].map(([anahtar, grup]) =>
    [anahtar, grup.konu]).sort((a, b) => a[1].localeCompare(b[1], 'tr')));
  if (ilerlemeGruplari.has(konu)) secim.value = konu;
  bul('ilerleme-ozet').hidden = !kayitlar.length;
  for (const id of ['ilerleme-yedek', 'ilerleme-markdown', 'ilerleme-yazdir', 'ilerleme-sil']) {
    bul(id).disabled = !kayitlar.length && !(id === 'ilerleme-sil' && bul('ilerleme-sakla').checked);
  }
  for (const dugme of document.querySelectorAll('[data-ilerleme-kimligi]')) {
    dugme.disabled = ilerlemeKimlikleri.has(dugme.dataset.ilerlemeKimligi);
  }
  ilerlemeKonusuGoster();
}

function ilerlemeyeEkle(kayit, durum) {
  try {
    const aday = ilerlemeBirlestir(ilerlemeKayitlari, [kayit]);
    ilerlemeYedekle(aday);
    ilerlemeyiGuncelle(aday, ilerlemeAnahtari(kayit.konu));
    if (ilerlemeyiSakla(durum)) bildir(durum, 'Oturum ilerlemeye eklendi.');
    return true;
  } catch (hata) {
    bildir(durum, hata.message);
    return false;
  }
}

function ilerlemeTablosu(baslik, sutunlar, satirlar) {
  const tablo = oge('table');
  tablo.className = 'ilerleme-tablosu';
  const bas = oge('tr');
  for (const metin of sutunlar) {
    const hucre = oge('th', metin);
    hucre.scope = 'col';
    bas.append(hucre);
  }
  const thead = oge('thead');
  thead.append(bas);
  const govde = oge('tbody');
  for (const [ad, ...degerler] of satirlar) {
    const satir = oge('tr');
    const hucre = oge('th', ad);
    hucre.scope = 'row';
    satir.append(hucre, ...degerler.map(metin => oge('td', metin)));
    govde.append(satir);
  }
  tablo.append(oge('caption', baslik), thead, govde);
  return tablo;
}

function svgOge(ad, nitelikler, metin) {
  const eleman = document.createElementNS('http://www.w3.org/2000/svg', ad);
  for (const [anahtar, deger] of Object.entries(nitelikler)) eleman.setAttribute(anahtar, deger);
  if (metin !== undefined) eleman.textContent = metin;
  return eleman;
}

function skorGrafigi(puanliKayitlar) {
  const grafik = svgOge('svg', { viewBox: '0 0 480 128', 'aria-hidden': 'true', class: 'ilerleme-grafik' });
  for (const puan of [100, 50, 0]) {
    const y = 12 + 104 * (100 - puan) / 100;
    grafik.append(svgOge('line', { x1: 40, x2: 470, y1: y, y2: y, class: 'grafik-izgara' }),
      svgOge('text', { x: 32, y: y + 4, 'text-anchor': 'end' }, puan));
  }
  const noktalar = new Map();
  puanliKayitlar.forEach(({ kaynak, skor }, i) => {
    if (!noktalar.has(kaynak)) noktalar.set(kaynak, []);
    noktalar.get(kaynak).push([puanliKayitlar.length === 1 ? 255 : 40 + 430 * i / (puanliKayitlar.length - 1),
      12 + 104 * (100 - skor) / 100]);
  });
  const aciklama = oge('ul');
  aciklama.className = 'grafik-aciklama';
  for (const [kaynak, seri] of noktalar) {
    const grup = svgOge('g', { class: `grafik-${kaynak}` });
    grup.append(svgOge('polyline', { points: seri.map(nokta => nokta.join(',')).join(' ') }));
    for (const [cx, cy] of seri) grup.append(svgOge('circle', { cx, cy, r: 3 }));
    grafik.append(grup);
    const kalem = oge('li', ilerlemeKaynaklari[kaynak]);
    kalem.className = `grafik-${kaynak}`;
    aciklama.append(kalem);
  }
  return [grafik, aciklama];
}

function kavramTabloSatiri({ ad, yanlis, gorulme, egilim, oncelik }) {
  return [ad, `${yanlis}/${gorulme}`, egilim, oncelik];
}

function siraliKavramTablosu(kavramlar) {
  const secim = oge('select');
  const siralamalar = [
    ['Tekrar önceliği', null],
    ['Yanlış oranı', (a, b) => b.yanlis / b.gorulme - a.yanlis / a.gorulme],
    ['Kavram adı', (a, b) => a.ad.localeCompare(b.ad, 'tr')],
  ];
  for (const [ad] of siralamalar) secim.append(oge('option', ad));
  const etiket = oge('label', 'Kavramları sırala');
  etiket.append(secim);
  const sonuc = oge('div');
  const goster = () => {
    const karsilastir = siralamalar[secim.selectedIndex][1];
    const sirali = karsilastir ? [...kavramlar].sort(karsilastir) : kavramlar;
    sonuc.replaceChildren(ilerlemeTablosu('Alt kavramlar', ['Kavram', 'Yanlış / görülme', 'Eğilim', 'Öncelik'],
      sirali.map(kavramTabloSatiri)));
  };
  secim.addEventListener('change', goster);
  goster();
  return [etiket, sonuc];
}

function ilerlemeTarihi(tarih) {
  return new Date(tarih).toLocaleString('tr', { dateStyle: 'short', timeStyle: 'short' });
}

function ilerlemeKonusuGoster() {
  const bolum = bul('ilerleme-konu-ozeti');
  const grup = ilerlemeGruplari.get(deger('ilerleme-konu'));
  bolum.replaceChildren();
  if (!grup) return;
  const { konu, kayitlar } = grup;
  const puanli = kayitlar.filter(({ skor }) => skor !== null);
  const kavramlar = kavramOzeti(kayitlar);
  bolum.append(oge('h3', 'Skor eğilimi'));
  if (puanli.length) bolum.append(...skorGrafigi(puanli));
  else bolum.append(oge('p', 'Bu konuda henüz puanlı oturum yok.'));
  bolum.append(ilerlemeTablosu('Oturum kayıtları', ['Tarih', 'Kaynak', 'Puan / 100'],
    [...kayitlar].reverse().map(({ tarih, kaynak, skor }) =>
      [ilerlemeTarihi(tarih), ilerlemeKaynaklari[kaynak], skor ?? '—'])));
  const adimlar = [...kayitlar].reverse().filter(({ sonrakiAdim }) => sonrakiAdim);
  if (adimlar.length) {
    const gecmis = oge('details');
    gecmis.append(oge('summary', 'Claude’un önerdiği adımlar'), liste('ul',
      adimlar.map(({ tarih, sonrakiAdim }) => `${ilerlemeTarihi(tarih)} · ${sonrakiAdim}`)));
    bolum.append(gecmis);
  }
  if (!kavramlar.length) return;
  bolum.append(...siraliKavramTablosu(kavramlar));
  const girdi = oturumGirdisi();
  const planlar = tekrarPlani(kayitlar, girdi);
  if (!planlar.length) return;
  bolum.append(oge('h3', 'Sonraki oturumda tekrar et'));
  for (const { konu: kavram, sorular, feynman } of planlar) {
    const kart = oge('details');
    kart.append(oge('summary', kavram), oge('h4', 'Kendine sor'), liste('ul', sorular),
      oge('h4', 'Feynman adımları'), liste('ol', feynman));
    bolum.append(kart);
  }
  const dugme = oge('button', 'Bu kavramlarla Claude’da aç');
  dugme.type = 'button';
  dugme.addEventListener('click', () => {
    const ayarlar = oturumGirdisi();
    const ayniKonu = ilerlemeAnahtari(ayarlar.konu) === ilerlemeAnahtari(konu);
    const girdi = {
      ...ayarlar, konu, hedef: 'kavram',
      alan: ayniKonu ? ayarlar.alan : '', not: ayniKonu ? ayarlar.not : '',
      odakKavramlari: planlar.map(plan => plan.konu),
    };
    try {
      sekmeAc(bul('sekme-oturum'));
      claudeOturumuAc(girdi);
      raporBaglaminiAyarla({ konu, not: girdi.not });
    } catch (hata) {
      bildir('oturum-durum', hata.message);
    }
  });
  const eylemler = oge('div');
  eylemler.className = 'eylemler';
  eylemler.append(dugme);
  bolum.append(eylemler);
}

bul('ilerleme-konu').addEventListener('change', ilerlemeKonusuGoster);
bul('ilerleme-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const veri = ozDegerlendirmeVerisi(deger('ilerleme-oz-konu'), deger('ilerleme-oz-skor'), deger('ilerleme-oz-kavramlar'));
    if (ilerlemeyeEkle(ilerlemeAdayi(veri), 'ilerleme-durum')) olay.currentTarget.reset();
  } catch (hata) {
    bildir('ilerleme-durum', hata.message);
  }
});

bul('ilerleme-sakla').addEventListener('change', olay => {
  const sakla = olay.currentTarget.checked;
  if (ilerlemeyiSakla('ilerleme-durum', !sakla)) {
    bildir('ilerleme-durum', sakla ? 'İlerleme bu tarayıcıda saklanıyor.' : 'Tarayıcıdaki ilerleme kaydı kaldırıldı.');
  } else {
    olay.currentTarget.checked = !sakla;
  }
  bul('ilerleme-sil').disabled = !ilerlemeKayitlari.length && !olay.currentTarget.checked;
});

bul('ilerleme-sil').addEventListener('click', () => {
  ilerlemeYuklemeIstegi++;
  if (!ilerlemeyiSakla('ilerleme-durum', true)) return;
  bul('ilerleme-sakla').checked = false;
  ilerlemeyiGuncelle([]);
  bildir('ilerleme-durum', 'İlerleme kayıtları silindi.');
});

bul('ilerleme-yedek').addEventListener('click', () =>
  dosyaIndir(ilerlemeYedekle(ilerlemeKayitlari), 'application/json', 'konu-ilerlemesi.json'));
bul('ilerleme-markdown').addEventListener('click', () =>
  dosyaIndir(ilerlemeMarkdown(ilerlemeGruplari, ilerlemeTarihi), 'text/markdown;charset=utf-8', 'konu-ilerlemesi.md'));
bul('ilerleme-yazdir').addEventListener('click', () => {
  const rapor = bul('ilerleme-yazili-rapor');
  rapor.replaceChildren(oge('h1', 'Konu ilerlemesi'));
  for (const { konu, kayitlar } of ilerlemeGruplari.values()) {
    const satirlar = kayitlar.map(({ tarih, kaynak, skor, kavramlar, sonrakiAdim }) => [
      ilerlemeTarihi(tarih), ilerlemeKaynaklari[kaynak], skor ?? '—',
      [...new Set(kavramlar.filter(({ yanlis }) => yanlis).map(({ ad }) => ad))].join(', ') || '—',
      sonrakiAdim || '—',
    ]);
    rapor.append(oge('h2', konu), ilerlemeTablosu('Oturumlar',
      ['Tarih', 'Kaynak', 'Puan / 100', 'Zorlanılan kavramlar', 'Sonraki adım'], satirlar));
    const kavramlar = kavramOzeti(kayitlar);
    if (kavramlar.length) {
      rapor.append(ilerlemeTablosu('Alt kavramlar', ['Kavram', 'Yanlış / görülme', 'Eğilim', 'Öncelik'],
        kavramlar.map(kavramTabloSatiri)));
    }
  }
  document.body.classList.add('ilerleme-yazdiriliyor');
  window.print();
});
window.addEventListener('afterprint', () => document.body.classList.remove('ilerleme-yazdiriliyor'));

bul('ilerleme-yukle').addEventListener('change', async olay => {
  const alan = olay.currentTarget;
  const dosya = alan.files[0];
  if (!dosya) return;
  const istek = ++ilerlemeYuklemeIstegi;
  alan.value = '';
  try {
    if (dosya.size > 3 * ilerlemeYedekSiniri) throw new Error('İlerleme yedeği boyut sınırını aşıyor.');
    const metin = await dosya.text();
    if (istek !== ilerlemeYuklemeIstegi) return;
    const aday = ilerlemeBirlestir(ilerlemeKayitlari, ilerlemeYedegiOku(metin));
    ilerlemeYedekle(aday);
    const eklenen = aday.length - ilerlemeKayitlari.length;
    ilerlemeyiGuncelle(aday);
    if (ilerlemeyiSakla('ilerleme-durum')) bildir('ilerleme-durum', `Yedekten ${eklenen} yeni kayıt eklendi.`);
  } catch (hata) {
    if (istek === ilerlemeYuklemeIstegi) bildir('ilerleme-durum', hata.message);
  }
});

try {
  const yedek = localStorage.getItem(ilerlemeDeposu);
  if (yedek !== null) {
    bul('ilerleme-sakla').checked = true;
    ilerlemeKayitlari = ilerlemeYedegiOku(yedek);
  }
} catch {
  bildir('ilerleme-durum', 'Tarayıcıdaki ilerleme kaydı okunamadı.');
}
ilerlemeyiGuncelle(ilerlemeKayitlari);

const kayitDeposu = 'sokratik-koc-kayit-v1';
const ornekKayit = `[00:01] Hoca: Isı yalıtımı, sıcaklık farkından doğan ısı geçişini yavaşlatmak demektir.
00:00:09 Öğretmen: Bir termosun amacı içeceğin sıcaklığını daha uzun süre korumaktır.
00:21 - Hoca: Metal kaşık çorbada hızla ısınır çünkü metal ısıyı iyi iletir.
[00:30] Speaker 1: Metal ile ahşap arasındaki fark ısı iletim hızıdır.
[00:42] Hoca: Örneğin, fırın eldivenindeki kumaş ısı geçişini yavaşlatır.
[00:51] Hoca: Önce kapların sıcaklığını ölç, sonra aynı süre boyunca ne kadar soğuduklarını karşılaştır.
[01:05] Öğretmen: Isı yalıtımı olan kap, aynı koşullarda sıcaklığını daha uzun süre korur.`;
let kayitOturumu;
let kayitDosyaIstegi = 0;

function kayitSecimleri() {
  return { seviye: deger('kayit-seviye'), adet: Number(deger('kayit-adet')) };
}

function kayitOturumuHazirla(metin, secimler, cevaplar = []) {
  const sorular = soruKagidi(metin, secimler);
  if (!sorular.length) {
    throw new Error('Soru oluşturmak için yeterli içerik bulunamadı. Bir kavramı, örneği veya nedenini açıklayan bir ders notu ekle.');
  }
  return {
    metin, ...secimler, sorular,
    cevaplar: sorular.map((_, i) => typeof cevaplar[i] === 'string' ? cevaplar[i].slice(0, 4000) : ''),
  };
}

function kaydiSakla() {
  try {
    if (!bul('kayit-sakla').checked) localStorage.removeItem(kayitDeposu);
    else if (kayitOturumu) {
      const { metin, seviye, adet, cevaplar } = kayitOturumu;
      localStorage.setItem(kayitDeposu, JSON.stringify({ metin, seviye, adet, cevaplar }));
    }
    return true;
  } catch {
    bildir('kayit-durum', 'Tarayıcı kaydı değiştirilemedi. Soru kağıdını bu sayfada kullanabilirsin.');
    return false;
  }
}

function kayitIlerlemesiniGoster() {
  const cevaplanan = kayitOturumu.cevaplar.filter(cevap => cevap.trim()).length;
  const durum = `${kayitOturumu.sorular.length} sorudan ${cevaplanan} tanesi cevaplandı.`;
  if (bul('kayit-ilerleme').textContent !== durum) bildir('kayit-ilerleme', durum);
}

function kayitSorulariniGoster() {
  const { sorular, cevaplar } = kayitOturumu;
  const maddeler = sorular.map(({ id, soru, ipucu, kaynakCumle }, i) => {
    const madde = oge('li');
    const baslik = oge('h4', soru);
    baslik.id = `kayit-${id}`;
    const etiket = oge('label', 'Cevabın');
    etiket.id = `kayit-cevap-${id}`;
    const cevap = oge('textarea');
    cevap.setAttribute('aria-labelledby', `${baslik.id} ${etiket.id}`);
    cevap.rows = 3;
    cevap.maxLength = 4000;
    cevap.value = cevaplar[i];
    etiket.append(cevap);

    const eylemler = oge('div');
    eylemler.className = 'eylemler';
    const ipucuDugmesi = oge('button', 'İpucu');
    ipucuDugmesi.type = 'button';
    const karsilastir = oge('button', 'Kaynakla karşılaştır');
    karsilastir.type = 'button';
    eylemler.append(ipucuDugmesi, karsilastir);

    const ipucuAlani = oge('ol');
    ipucuAlani.setAttribute('aria-live', 'polite');
    ipucuAlani.hidden = true;
    let ipucuAdimi = 0;
    ipucuDugmesi.addEventListener('click', () => {
      ipucuAlani.hidden = false;
      ipucuAlani.append(oge('li', ipucu[ipucuAdimi++]));
      ipucuDugmesi.textContent = ipucuAdimi === ipucu.length ? 'İpuçları gösterildi' : 'Anahtar sözcük ipucu';
      if (ipucuAdimi === ipucu.length) ipucuDugmesi.disabled = true;
    });

    const durum = oge('p');
    durum.className = 'durum';
    durum.setAttribute('role', 'status');
    const geriBildirim = oge('div');
    geriBildirim.className = 'sonuc';
    geriBildirim.hidden = true;
    geriBildirim.tabIndex = -1;
    cevap.addEventListener('input', () => {
      cevaplar[i] = cevap.value;
      geriBildirim.hidden = true;
      durum.textContent = '';
      kayitIlerlemesiniGoster();
      if (bul('kayit-sakla').checked) kaydiSakla();
    });
    karsilastir.addEventListener('click', () => {
      if (!cevap.value.trim()) {
        durum.textContent = 'Kaynağı açmadan önce kendi cevabını yaz.';
        cevap.focus();
        return;
      }
      const { deginilen, atlanan, uyari } = cevapKarsilastir(cevap.value, kaynakCumle);
      geriBildirim.replaceChildren(oge('h5', 'Kaynak parçası'), oge('blockquote', kaynakCumle),
        oge('p', `Değindiklerin · ${deginilen.join(', ') || 'Eşleşme bulunamadı'}`),
        oge('p', `Atladıkların · ${atlanan.join(', ') || 'Tüm terimlere değindin'}`),
        ...(uyari ? [oge('p', uyari)] : []));
      geriBildirim.hidden = false;
      geriBildirim.focus();
    });
    madde.append(baslik, etiket, eylemler, ipucuAlani, durum, geriBildirim);
    return madde;
  });
  bul('kayit-sorular').replaceChildren(...maddeler);
  bul('kayit-sonuc').hidden = false;
  bul('kayit-prompt-kutu').hidden = true;
  bul('kayit-prompt').value = '';
  bildir('kayit-prompt-durum', '');
  kayitIlerlemesiniGoster();
}

bul('kayit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  kayitDosyaIstegi++;
  try {
    const metin = deger('kayit-metin');
    const secimler = kayitSecimleri();
    const onceki = kayitOturumu;
    const ayni = onceki?.metin === metin && onceki.seviye === secimler.seviye && onceki.adet === secimler.adet;
    kayitOturumu = kayitOturumuHazirla(metin, secimler, ayni ? onceki.cevaplar : []);
    kayitSorulariniGoster();
    const sayi = kayitOturumu.sorular.length;
    if (kaydiSakla()) bildir('kayit-durum', sayi < secimler.adet
      ? `Bu nottan ${sayi} farklı soru üretilebildi.` : '');
    bul('kayit-baslik').focus();
  } catch (hata) {
    bildir('kayit-durum', hata.message);
  }
});
bul('kayit-sakla').addEventListener('change', olay => {
  const alan = olay.currentTarget;
  if (kaydiSakla()) bildir('kayit-durum', alan.checked
    ? 'Soru kağıdı ve cevaplar bu tarayıcıya kaydediliyor.' : 'Tarayıcıdaki soru kağıdı kaydı kaldırıldı.');
  else alan.checked = !alan.checked;
});
bul('kayit-form').addEventListener('input', olay => {
  if (olay.target.id === 'kayit-dosya') return;
  kayitDosyaIstegi++;
  if (kayitOturumu && !bul('kayit-sonuc').hidden) bildir('kayit-durum', 'Değişiklikleri uygulamak için yeni soru kağıdı oluştur.');
});
bul('kayit-ornek').addEventListener('click', () => {
  kayitDosyaIstegi++;
  bul('kayit-metin').value = ornekKayit;
  bildir('kayit-durum', 'Kurgusal ısı yalıtımı kaydı yüklendi.');
  bul('kayit-metin').focus();
});
bul('kayit-dosya').addEventListener('change', async olay => {
  const alan = olay.currentTarget;
  const dosya = alan.files[0];
  if (!dosya) return;
  const istek = ++kayitDosyaIstegi;
  alan.value = '';
  try {
    if (!/\.(?:txt|vtt|srt)$/iu.test(dosya.name)) throw new Error('.txt, .vtt veya .srt dosyası seç.');
    if (dosya.size > kayitSiniri * 4) throw new Error('Dosya boyut sınırını aşıyor.');
    const metin = await dosya.text();
    if (istek !== kayitDosyaIstegi) return;
    if (metin.length > kayitSiniri) throw new Error('Kayıt en fazla 100.000 karakter olabilir.');
    bul('kayit-metin').value = metin;
    bildir('kayit-durum', 'Dosya yüklendi. Soru kağıdı oluşturabilirsin.');
  } catch (hata) {
    if (istek === kayitDosyaIstegi) bildir('kayit-durum', hata.message);
  }
});

bul('kayit-indir').addEventListener('click', () => dosyaIndir(kayitMarkdown(kayitOturumu.sorular),
  'text/markdown;charset=utf-8', 'kayittan-soru-kagidi.md'));
bul('kayit-yazdir').addEventListener('click', () => {
  const { sorular } = kayitOturumu;
  const sorularListesi = oge('ol');
  for (const { soru } of sorular) {
    const madde = oge('li');
    const bosluk = oge('div');
    bosluk.className = 'kayit-cevap-boslugu';
    madde.append(oge('p', soru), bosluk);
    sorularListesi.append(madde);
  }
  bul('kayit-yazili-kagit').replaceChildren(oge('h1', 'Kayıttan soru kağıdı'), sorularListesi,
    oge('h2', 'Cevap anahtarı'), liste('ol', sorular.map(({ kaynakCumle }) => kaynakCumle)));
  document.body.classList.add('kayit-yazdiriliyor');
  window.print();
});
window.addEventListener('afterprint', () => document.body.classList.remove('kayit-yazdiriliyor'));

function kayitPromptKopyala() {
  return panoyaKopyala('kayit-prompt', 'kayit-prompt-durum', 'İstem kopyalandı. Claude sohbetine yapıştır.',
    'İstemi seçip elle kopyalayabilirsin.');
}
bul('kayit-kopyala').addEventListener('click', kayitPromptKopyala);
bul('kayit-claude').addEventListener('click', () => {
  bul('kayit-prompt').value = kayitPromptUret(kayitOturumu.sorular, kayitOturumu.seviye);
  bul('kayit-prompt-kutu').hidden = false;
  void kayitPromptKopyala();
  window.open('https://claude.ai/new', '_blank', 'noopener,noreferrer');
});

try {
  const kayitli = localStorage.getItem(kayitDeposu);
  if (kayitli !== null) {
    const { metin, seviye, adet, cevaplar } = JSON.parse(kayitli);
    if (!kayitSeviyeleri.includes(seviye) || !Array.isArray(cevaplar)) throw new Error();
    kayitOturumu = kayitOturumuHazirla(metin, { seviye, adet }, cevaplar);
    bul('kayit-metin').value = metin;
    bul('kayit-seviye').value = seviye;
    bul('kayit-adet').value = adet;
    bul('kayit-sakla').checked = true;
    kayitSorulariniGoster();
  }
} catch {
  bildir('kayit-durum', 'Tarayıcıdaki soru kağıdı kaydı okunamadı.');
}
