import test from 'node:test';
import assert from 'node:assert/strict';
import { isoHafta, haftalikOzet, gunlukYedekle, gunlukYedegiOku, gunlukMarkdown } from '../docs/lib/gunluk.js';

const oturum = {
  tarih: '2020-12-31', dil: 'Python', konu: 'Döngüler', seviye: 3, ogrendim: 'Örneği elle izledim.',
  takildigim: ['İndeks', 'İndeks'], kavramlar: [{ ad: 'İNDEKS', durum: 'eksik' }, { ad: 'Toplam', durum: 'anladi' }],
};

test('ISO hafta yıl sınırında doğru gruplanır, eksikler Türkçe ve oturum bazında sayılır', () => {
  assert.equal(isoHafta('2021-01-03'), '2020-W53');
  assert.equal(isoHafta('2021-01-04'), '2021-W01');
  assert.equal(isoHafta('2018-12-31'), '2019-W01');
  assert.throws(() => isoHafta('2021-02-29'));
  assert.deepEqual(haftalikOzet([oturum, { ...oturum, tarih: '2021-01-03', seviye: 2, takildigim: ['indeks'] },
    { ...oturum, tarih: '2021-01-04', seviye: 1, takildigim: [], kavramlar: [] }]), [
    { hafta: '2020-W53', oturumSayisi: 2, ortalamaIpucu: 2.5, eksikKavramlar: [{ ad: 'İndeks', sayi: 2 }] },
    { hafta: '2021-W01', oturumSayisi: 1, ortalamaIpucu: 1, eksikKavramlar: [] },
  ]);
});

test('Yedek gidiş dönüşü, doğrulama ve öğretmen için Markdown', () => {
  assert.deepEqual(gunlukYedegiOku(gunlukYedekle([oturum])), [oturum]);
  for (const metin of ['{}', '[]', '{', '{"surum":2,"oturumlar":[]}',
    ...[{ tarih: '2021-02-30' }, { seviye: '1' }, { dil: 'C' }, { takildigim: 'Dizi' },
      { konu: '   ' }, { kavramlar: [{ ad: 'x', durum: 'baska' }] }]
      .map(degisiklik => JSON.stringify({ surum: 1, oturumlar: [oturum, { ...oturum, ...degisiklik }] }))]) {
    assert.throws(() => gunlukYedegiOku(metin), /Mevcut kayıtlar korunuyor/);
  }
  const md = gunlukMarkdown([oturum]);
  assert.match(md, /2020-W53.*1 oturum.*Ortalama ipucu 3/);
  assert.match(md, /2020-12-31 · Python · Döngüler/);
  assert.match(md, /Örneği elle izledim/);
  assert.doesNotMatch(md, /gizlendi|tarayıcı/);
});
