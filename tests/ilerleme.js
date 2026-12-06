import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ilerlemeBirlestir, ilerlemeyiGrupla, kavramOzeti, tekrarPlani,
  ilerlemeYedekle, ilerlemeYedegiOku, ilerlemeMarkdown, testIlerlemeVerisi, ozDegerlendirmeVerisi,
} from '../docs/lib/ilerleme.js';

const kavram = (ad, yanlis = true) => ({ ad, yanlis });
const kayit = (i, kavramlar = [], diger = {}) => ({
  id: `kayit-${i}`, tarih: `2026-12-${String(i).padStart(2, '0')}T08:00:00.000Z`,
  konu: '  İSTATİSTİK   I  ', kaynak: 'on', skor: 60, kavramlar, ...diger,
});

test('Kayıtlar Türkçe harf ve boşluğa göre gruplanır ve tarihe göre sıralanır', () => {
  const onceki = [kayit(3)];
  const kayitlar = ilerlemeBirlestir(onceki, [
    kayit(1, [], { konu: 'istatistik\tı', kaynak: 'son', skor: 0 }),
    kayit(2, [], { konu: 'Fizik', kaynak: 'oz', skor: null }),
  ]);
  const gruplar = ilerlemeyiGrupla(kayitlar);
  assert.equal(onceki.length, 1);
  assert.deepEqual([...gruplar.keys()], ['istatistik ı', 'fizik']);
  assert.deepEqual(gruplar.get('istatistik ı').kayitlar.map(({ id, skor }) => [id, skor]), [
    ['kayit-1', 0], ['kayit-3', 60],
  ]);
  assert.throws(() => ilerlemeBirlestir(kayitlar, [kayit(4, [], { skor: 101 })]), /puanını/);
  assert.throws(() => ilerlemeBirlestir(kayitlar, [kayit(4, [], { tarih: '2026-02-30T08:00:00.000Z' })]), /tarihini/);
});

test('Son üç oturumda kavramın yanlış oranı kıyaslanır ve eksik gözlem ayrılır', () => {
  const azalma = 'KUVVET';
  const artma = 'Hız';
  const sabit = 'Sabit';
  const ozet = kavramOzeti([
    kayit(1, [kavram(azalma, false)]),
    kayit(2, [kavram(azalma), kavram(artma, false), kavram(sabit), kavram(sabit, false)]),
    kayit(3, [kavram('Teğet')]),
    kayit(4, [kavram('kuvvet', false), kavram(artma), kavram(sabit), kavram(sabit, false)]),
  ]);
  assert.deepEqual(Object.fromEntries(ozet.map(({ ad, egilim }) => [ad, egilim])), {
    [azalma]: 'İyileşiyor', [artma]: 'Kötüleşiyor', [sabit]: 'Aynı', 'Teğet': 'Yetersiz veri',
  });
  assert.deepEqual(ozet.find(({ ad }) => ad === sabit),
    { ad: sabit, gorulme: 4, yanlis: 2, egilim: 'Aynı', oncelik: 6 });
});

test('Yakın ve sık yanlışlar sıralanır, çevrimdışı plan ilk iki kavramı alır', () => {
  const kayitlar = [
    kayit(1, [kavram('Oran'), kavram('Oran'), kavram('Oran'), kavram('Oran')]),
    kayit(2, [kavram('Seri'), kavram('Türev'), kavram('Limit', false)]),
    kayit(3, [kavram('Seri')]),
    kayit(4, [kavram('Türev', false)]),
  ];
  assert.deepEqual(kavramOzeti(kayitlar).map(({ ad, oncelik }) => [ad, oncelik]),
    [['Seri', 6], ['Oran', 4], ['Türev', 3], ['Limit', 0]]);
  const planlar = tekrarPlani(kayitlar, { seviye: 'Lise', sure: 15 });
  assert.deepEqual(planlar.map(({ konu }) => konu), ['Seri', 'Oran']);
  assert.ok(planlar.every(({ sorular, feynman }) => sorular.length && feynman.length));
});

test('JSON yedeği kimliğe göre birleştirilir ve çakışmada eski kayıt korunur', () => {
  const onceki = ilerlemeBirlestir([], [kayit(1)]);
  const ikinci = kayit(2, [kavram('Yığın')], { kaynak: 'claude', skor: null, sonrakiAdim: 'Yığını çiz.' });
  const yeni = ilerlemeYedegiOku(ilerlemeYedekle([kayit(1, [], { skor: 80 }), ikinci, ikinci]));
  const sonuc = ilerlemeBirlestir(onceki, yeni);
  assert.equal(sonuc.length, 2);
  assert.equal(sonuc[0].skor, 60);
  assert.deepEqual(ilerlemeBirlestir(sonuc, yeni), sonuc);
  assert.equal(sonuc[1].sonrakiAdim, 'Yığını çiz.');
  for (const bozuk of ['{', '{"surum":2,"kayitlar":[]}', '{"surum":1,"kayitlar":[null]}']) {
    assert.throws(() => ilerlemeYedegiOku(bozuk), /Geçerli bir ilerleme JSON yedeği seç/);
  }
});

test('Markdown raporu kaynak, skor, kavram ve sonraki adımı güvenli metin olarak içerir', () => {
  const gruplar = ilerlemeyiGrupla(ilerlemeBirlestir([], [
    kayit(1, [kavram('Dizi | yığın')]),
    kayit(2, [], { kaynak: 'claude', skor: null, sonrakiAdim: '<b>Örnek</b>' }),
  ]));
  const metin = ilerlemeMarkdown(gruplar);
  assert.match(metin, /Ön test · 60\/100/);
  assert.match(metin, /Claude raporu · Puansız/);
  assert.ok(metin.includes('Dizi \\| yığın'));
  assert.ok(metin.includes('\\<b\\>Örnek'));
});

test('100 KB geçerli ve bozuk ilerleme yedekleri 200 ms altında işlenir', () => {
  const yedek = ilerlemeYedekle(Array.from({ length: 25 }, (_, i) =>
    kayit(i + 1, Array.from({ length: 30 }, (_, j) => kavram(`Alt kavram ${j} ` + 'x'.repeat(92))))));
  assert.ok(yedek.length > 100_000);
  for (const girdi of [yedek, 'x'.repeat(100_000), '{'.repeat(100_000),
    '-\n'.repeat(50_000), ' '.repeat(99_999) + '[', '['.repeat(50_000) + ']'.repeat(50_000)]) {
    const calistir = () => {
      if (girdi === yedek) kavramOzeti([...ilerlemeyiGrupla(ilerlemeYedegiOku(girdi)).values()][0].kayitlar);
      else assert.throws(() => ilerlemeYedegiOku(girdi), /Geçerli bir ilerleme JSON yedeği seç/);
    };
    calistir();
    const bas = performance.now();
    calistir();
    assert.ok(performance.now() - bas < 200);
  }
});

test('Ölçme ve öz değerlendirme verileri puanı ve kavram gözlemlerini taşır', () => {
  const sorular = [{ kavram: 'Yığın', dogru: 0 }, { kavram: 'Yığın', dogru: 1 }];
  assert.deepEqual(testIlerlemeVerisi('Diziler', 'son', 1, sorular, [0, 0]), {
    konu: 'Diziler', kaynak: 'son', skor: 50, kavramlar: [kavram('Yığın', false), kavram('Yığın')],
  });
  const oz = ozDegerlendirmeVerisi('Diziler', '0', 'İndeks\r\nindeks\n  ');
  assert.deepEqual(oz, { konu: 'Diziler', kaynak: 'oz', skor: 0, kavramlar: [kavram('İndeks')] });
  assert.throws(() => ozDegerlendirmeVerisi('Diziler', '', '  '), /Bir puan/);
});
