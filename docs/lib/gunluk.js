import { ipucuSeviyeleri, kavramDurumlari, kodDilleri } from './kod.js';

export const gunlukOturumSiniri = 1000;
const yedekSiniri = 8_000_000;
const tarihDeseni = /^\d{4}-\d{2}-\d{2}$/;

function tarihOku(tarih) {
  if (typeof tarih !== 'string' || !tarihDeseni.test(tarih)) throw new Error('Oturum tarihi geçersiz.');
  const gun = new Date(tarih + 'T00:00:00Z');
  if (!Number.isFinite(+gun) || gun.toISOString().slice(0, 10) !== tarih) throw new Error('Oturum tarihi geçersiz.');
  return gun;
}

export function isoHafta(tarih) {
  const gun = tarihOku(tarih);
  gun.setUTCDate(gun.getUTCDate() + 4 - (gun.getUTCDay() || 7));
  const yil = gun.getUTCFullYear();
  const ocak = new Date(+gun);
  ocak.setUTCMonth(0, 1);
  const hafta = Math.ceil(((gun - ocak) / 86_400_000 + 1) / 7);
  return `${String(yil).padStart(4, '0')}-W${String(hafta).padStart(2, '0')}`;
}

function metinOku(metin, limit) {
  if (typeof metin !== 'string' || metin.length > limit || !metin.trim()) throw new Error('Günlükteki metin alanlarını kontrol et.');
  return metin.trim();
}

export function gunlukOturumuOku({ tarih, dil, konu, ogrendim, takildigim, kavramlar, seviye }) {
  tarihOku(tarih);
  if (!kodDilleri.includes(dil) || !ipucuSeviyeleri.includes(seviye) ||
      !Array.isArray(takildigim) || takildigim.length > 20 ||
      !Array.isArray(kavramlar) || kavramlar.length > 3000) throw new Error('Günlük oturumu geçersiz.');
  return {
    tarih, dil, seviye,
    konu: metinOku(konu, 180),
    ogrendim: metinOku(ogrendim, 2000),
    takildigim: takildigim.map(ad => metinOku(ad, 120)),
    kavramlar: kavramlar.map(kavram => {
      if (!kavramDurumlari.includes(kavram?.durum)) throw new Error('Kavram durumu geçersiz.');
      return { ad: metinOku(kavram.ad, 120), durum: kavram.durum };
    }),
  };
}

export function gunlukYedekle(oturumlar) {
  if (!Array.isArray(oturumlar) || oturumlar.length > gunlukOturumSiniri) throw new Error('Günlük en fazla 1.000 oturum içerebilir.');
  const metin = JSON.stringify({ surum: 1, oturumlar: oturumlar.map(gunlukOturumuOku) });
  if (metin.length > yedekSiniri) throw new Error('Günlük yedeği boyut sınırını aşıyor.');
  return metin;
}

export function gunlukYedegiOku(metin) {
  try {
    if (typeof metin !== 'string' || metin.length > yedekSiniri) throw new Error();
    const veri = JSON.parse(metin);
    if (veri?.surum !== 1 || !Array.isArray(veri.oturumlar) || veri.oturumlar.length > gunlukOturumSiniri) throw new Error();
    return veri.oturumlar.map(gunlukOturumuOku);
  } catch {
    throw new Error('Geçerli bir kod mentörü günlük yedeği seç. Mevcut kayıtlar korunuyor.');
  }
}

export function haftalikOzet(oturumlar) {
  const haftalar = new Map();
  for (const { tarih, seviye, kavramlar, takildigim } of oturumlar) {
    const hafta = isoHafta(tarih);
    if (!haftalar.has(hafta)) haftalar.set(hafta, { oturumSayisi: 0, toplam: 0, eksikler: new Map() });
    const grup = haftalar.get(hafta);
    grup.oturumSayisi++;
    grup.toplam += seviye;
    const sayilan = new Set();
    for (const ad of [...takildigim, ...kavramlar.filter(k => k.durum === 'eksik').map(k => k.ad)]) {
      const anahtar = ad.toLocaleLowerCase('tr');
      if (sayilan.has(anahtar)) continue;
      sayilan.add(anahtar);
      if (!grup.eksikler.has(anahtar)) grup.eksikler.set(anahtar, { ad, sayi: 0 });
      grup.eksikler.get(anahtar).sayi++;
    }
  }
  return [...haftalar.keys()].sort().map(hafta => {
    const { oturumSayisi, toplam, eksikler } = haftalar.get(hafta);
    return {
      hafta, oturumSayisi, ortalamaIpucu: toplam / oturumSayisi,
      eksikKavramlar: [...eksikler.values()].sort((a, b) => b.sayi - a.sayi || a.ad.localeCompare(b.ad, 'tr')),
    };
  });
}

export const kavramDurumMetni = { anladi: 'Anladı', kismen: 'Kısmen anladı', eksik: 'Eksik' };

function markdownMetni(metin) {
  return metin.replace(/\s+/g, ' ').replace(/[\\`*_{}\[\]()<>#+\-.!|&~]/g, '\\$&');
}

export function gunlukMarkdown(oturumlar) {
  const haftalar = haftalikOzet(oturumlar).map(({ hafta, oturumSayisi, ortalamaIpucu, eksikKavramlar }) =>
    `- ${hafta} · ${oturumSayisi} oturum · Ortalama ipucu ${ortalamaIpucu.toLocaleString('tr', { maximumFractionDigits: 2 })}` +
    (eksikKavramlar.length ? ` · Eksik kavramlar: ${eksikKavramlar.map(({ ad, sayi }) => `${markdownMetni(ad)} (${sayi})`).join(', ')}` : ''));
  const kayitlar = oturumlar.map(({ tarih, dil, konu, seviye, ogrendim, takildigim, kavramlar }) =>
    [`### ${tarih} · ${dil} · ${markdownMetni(konu)}`, '', `İpucu seviyesi ${seviye}`, '',
      `**Bugün ne öğrendim?** ${markdownMetni(ogrendim)}`,
      ...(takildigim.length ? ['', `**Takıldığım kavramlar:** ${takildigim.map(markdownMetni).join(', ')}`] : []),
      ...(kavramlar.length ? ['', ...kavramlar.map(({ ad, durum }) =>
        `- ${markdownMetni(ad)} · ${kavramDurumMetni[durum]}`)] : [])].join('\n'));
  return ['# Kod mentörü öğrenme günlüğü', '## Haftalık özet', haftalar.join('\n'), '## Oturumlar', ...kayitlar].join('\n\n') + '\n';
}
