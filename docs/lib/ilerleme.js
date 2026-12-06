import { planUret } from './koc.js';

export const ilerlemeKaynaklari = {
  on: 'Ön test', son: 'Son test', claude: 'Claude raporu', oz: 'Öz değerlendirme',
};
export const ilerlemeYedekSiniri = 2_000_000;
const kayitSiniri = 1000;

function bosluklariTopla(metin) {
  return metin.trim().split(/\s+/).join(' ');
}

export function ilerlemeAnahtari(metin) {
  return bosluklariTopla(metin).normalize('NFC').toLocaleLowerCase('tr').normalize('NFC');
}

function alan(metin, sinir, bosOlabilir = false) {
  if (typeof metin !== 'string' || metin.length > sinir || (!bosOlabilir && !metin.trim())) {
    throw new Error('İlerleme kaydındaki metin alanlarını kontrol et.');
  }
  return bosluklariTopla(metin);
}

export function ilerlemeKaydiOku(kayit) {
  const { id, tarih, konu, kaynak, skor = null, kavramlar = [], sonrakiAdim = '' } = kayit ?? {};
  if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(id) ||
      typeof tarih !== 'string' || tarih.length !== 24 || !Number.isFinite(Date.parse(tarih)) ||
      new Date(tarih).toISOString() !== tarih ||
      typeof kaynak !== 'string' || !Object.hasOwn(ilerlemeKaynaklari, kaynak) ||
      (skor !== null && (!Number.isInteger(skor) || skor < 0 || skor > 100)) ||
      !Array.isArray(kavramlar) || kavramlar.length > 40) {
    throw new Error('İlerleme kaydının tarihini, kaynağını, puanını ve kavramlarını kontrol et.');
  }
  return {
    id, tarih, kaynak, skor, konu: alan(konu, 180),
    kavramlar: kavramlar.map(kavram => {
      if (typeof kavram?.yanlis !== 'boolean') throw new Error('Kavram sonucu geçersiz.');
      return { ad: alan(kavram.ad, 120), yanlis: kavram.yanlis };
    }),
    sonrakiAdim: alan(sonrakiAdim, 1200, true),
  };
}

export function testIlerlemeVerisi(konu, kaynak, puan, sorular, yanitlar) {
  return {
    konu, kaynak, skor: Math.round(100 * puan / sorular.length),
    kavramlar: sorular.map(({ kavram, dogru }, i) => ({ ad: kavram, yanlis: dogru !== yanitlar[i] })),
  };
}

export function ozDegerlendirmeVerisi(konu, puan, metin) {
  const kavramlar = new Map();
  for (const satir of metin.split(/\r\n?|\n/)) {
    const ad = satir.trim();
    if (!ad) continue;
    const anahtar = ilerlemeAnahtari(ad);
    if (!kavramlar.has(anahtar)) kavramlar.set(anahtar, { ad, yanlis: true });
  }
  if (puan === '' && !kavramlar.size) throw new Error('Bir puan veya takıldığın en az bir kavramı yaz.');
  return { konu, kaynak: 'oz', skor: puan === '' ? null : Number(puan), kavramlar: [...kavramlar.values()] };
}

export function ilerlemeBirlestir(kayitlar, yeniKayitlar) {
  const sonuc = new Map(kayitlar.map(kayit => [kayit.id, kayit]));
  for (const veri of yeniKayitlar) {
    const kayit = ilerlemeKaydiOku(veri);
    if (!sonuc.has(kayit.id)) sonuc.set(kayit.id, kayit);
  }
  if (sonuc.size > kayitSiniri) throw new Error('İlerleme en fazla 1.000 kayıt içerebilir.');
  return [...sonuc.values()];
}

export function ilerlemeYedekle(kayitlar) {
  const metin = JSON.stringify({ surum: 1, kayitlar });
  if (metin.length > ilerlemeYedekSiniri) throw new Error('İlerleme yedeği boyut sınırını aşıyor.');
  return metin;
}

export function ilerlemeYedegiOku(metin) {
  try {
    if (typeof metin !== 'string' || metin.length > ilerlemeYedekSiniri) throw new Error();
    const veri = JSON.parse(metin);
    if (veri?.surum !== 1 || !Array.isArray(veri.kayitlar) || veri.kayitlar.length > kayitSiniri) throw new Error();
    return ilerlemeBirlestir([], veri.kayitlar);
  } catch {
    throw new Error('Geçerli bir ilerleme JSON yedeği seç. Mevcut kayıtlar korunuyor.');
  }
}

export function ilerlemeyiGrupla(kayitlar) {
  const gruplar = new Map();
  for (const kayit of kayitlar) {
    const anahtar = ilerlemeAnahtari(kayit.konu);
    if (!gruplar.has(anahtar)) gruplar.set(anahtar, { konu: kayit.konu, kayitlar: [] });
    gruplar.get(anahtar).kayitlar.push(kayit);
  }
  for (const grup of gruplar.values()) {
    grup.kayitlar.sort((a, b) => a.tarih.localeCompare(b.tarih));
  }
  return gruplar;
}

export function kavramOzeti(kayitlar) {
  const kavramlar = new Map();
  const yakinSinir = kayitlar.length - 3;
  kayitlar.forEach((kayit, i) => {
    const oturum = new Map();
    for (const { ad, yanlis } of kayit.kavramlar) {
      const anahtar = ilerlemeAnahtari(ad);
      if (!kavramlar.has(anahtar)) kavramlar.set(anahtar, { ad, gorulme: 0, yanlis: 0, yakin: [] });
      if (!oturum.has(anahtar)) oturum.set(anahtar, { gorulme: 0, yanlis: 0 });
      const sayim = oturum.get(anahtar);
      sayim.gorulme++;
      sayim.yanlis += Number(yanlis);
    }
    for (const [anahtar, sayim] of oturum) {
      const toplam = kavramlar.get(anahtar);
      toplam.gorulme += sayim.gorulme;
      toplam.yanlis += sayim.yanlis;
      if (i >= yakinSinir) toplam.yakin.push(sayim);
    }
  });

  return [...kavramlar.values()].map(({ ad, gorulme, yanlis, yakin }) => {
    const ilk = yakin[0];
    const son = yakin.at(-1);
    const fark = yakin.length < 2 ? 0 : son.yanlis * ilk.gorulme - ilk.yanlis * son.gorulme;
    const egilim = yakin.length < 2 ? 'Yetersiz veri' : fark < 0 ? 'İyileşiyor' : fark > 0 ? 'Kötüleşiyor' : 'Aynı';
    const oncelik = yanlis + 2 * yakin.reduce((toplam, sayim) => toplam + sayim.yanlis, 0);
    return { ad, gorulme, yanlis, egilim, oncelik };
  }).sort((a, b) => b.oncelik - a.oncelik || b.yanlis / b.gorulme - a.yanlis / a.gorulme ||
    a.ad.localeCompare(b.ad, 'tr'));
}

export function tekrarPlani(kayitlar, girdi) {
  return kavramOzeti(kayitlar).filter(kavram => kavram.yanlis > 0).slice(0, 2)
    .map(({ ad }) => planUret({ ...girdi, konu: ad, hedef: 'kavram', not: '' }));
}

export function ilerlemeMarkdown(gruplar, tarihMetni = tarih => tarih) {
  const duz = metin => metin.replace(/[\\`*_{}\[\]()<>#+\-.!|&~]/g, '\\$&');
  const bolumler = [...gruplar.values()].map(({ konu, kayitlar }) => {
    const satirlar = kayitlar.map(({ tarih, kaynak, skor, kavramlar, sonrakiAdim }) => {
      const yanlislar = [...new Set(kavramlar.filter(kavram => kavram.yanlis).map(({ ad }) => duz(ad)))];
      return [
        `- ${tarihMetni(tarih)} · ${ilerlemeKaynaklari[kaynak]} · ${skor === null ? 'Puansız' : skor + '/100'}`,
        ...(yanlislar.length ? [`  - Zorlanılan kavramlar · ${yanlislar.join(', ')}`] : []),
        ...(sonrakiAdim ? [`  - Sonraki adım · ${duz(sonrakiAdim)}`] : []),
      ].join('\n');
    });
    const kavramlar = kavramOzeti(kayitlar).map(({ ad, gorulme, yanlis, egilim, oncelik }) =>
      `| ${duz(ad)} | ${yanlis}/${gorulme} | ${egilim} | ${oncelik} |`);
    return [
      `## ${duz(konu)}`, '### Oturumlar', satirlar.join('\n'),
      ...(kavramlar.length ? ['### Alt kavramlar', [
        '| Kavram | Yanlış / görülme | Eğilim | Tekrar önceliği |',
        '| --- | --- | --- | --- |', ...kavramlar,
      ].join('\n')] : []),
    ].join('\n\n');
  });
  return ['# Konu ilerlemesi', ...bolumler].join('\n\n') + '\n';
}
