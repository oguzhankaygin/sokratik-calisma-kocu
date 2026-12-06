import test from 'node:test';
import assert from 'node:assert/strict';
import { raporOku } from '../docs/lib/rapor.js';

const rapor = { ozet: '  Çözümde "}" kullandım. ', sonraki_adim: '  Ölç ', alintilar: ['Türkçe örnek', 'Uydurma', 'Türkçe örnek'] };
const json = JSON.stringify(rapor);

test('Düz JSON, kod bloğu ve açık parantezli çevre metninde ilk geçerli rapor bulunur', () => {
  const beklenen = { ozet: 'Çözümde "}" kullandım.', sonrakiAdim: 'Ölç', alintilar: ['Türkçe örnek'], zayifNoktalar: [], atilan: 1 };
  for (const onEk of ['', 'Önsöz { geçersiz } ', 'Örnek {tarih gibi. ', '{"a" ve devamı ', '{{{{{', '{"yanlis":true} ']) {
    assert.deepEqual(raporOku(onEk + json + ' dipnot', 'Bir Türkçe örnek yazdık.'), beklenen);
  }
  assert.deepEqual(raporOku('Ön bilgi\n```JSON\r\n' + json + '\n```\nSon bilgi', 'Bir Türkçe örnek yazdık.'), beklenen);
});

test('Şema denetlenir ve doğrulanan alanlar güvenli uzunluğa kırpılır', () => {
  const alinti = 'ö'.repeat(260);
  const veri = { ozet: '🦉'.repeat(1300), sonraki_adim: 'ş'.repeat(601), alintilar: [alinti, 'a', 'b', 'c', 'Ö'] };
  const sonuc = raporOku(JSON.stringify(veri), alinti + ' abc');
  assert.equal(Array.from(sonuc.ozet).length, 1200);
  assert.equal(sonuc.sonrakiAdim.length, 600);
  assert.deepEqual(sonuc.alintilar, ['ö'.repeat(240), 'a', 'b']);
  assert.equal(sonuc.atilan, 2);
  assert.deepEqual(raporOku(json).alintilar, []);
  for (const metin of ['{}', 'null', 'bozuk', JSON.stringify({ ...rapor, ozet: '  ' }), 'x'.repeat(16001)]) {
    assert.throws(() => raporOku(metin));
  }
});

test('Rapor boş dizileri tamamlar, kötü öğeleri atar ve kısaltılmış alıntıları doğrular', () => {
  assert.deepEqual(raporOku('{"ozet":"Özet","sonraki_adim":"Tekrar et","ek":true}').zayifNoktalar, []);
  const metin = JSON.stringify({ ...rapor, alintilar: [123, " “ortalama” — hız…sonuç "], zayif_noktalar: [
    { kavram: 'Değişim hızı', alinti: '"ortalama" - hız ... sonuç' },
    { kavram: 'Türev', alinti: 'sonuç … ortalama' },
    { kavram: 'Eğim', alinti: '… ...' }, null,
  ] });
  const sonuc = raporOku(metin, '"ortalama"\n -    hız hesaplanınca sonuç çıkar');
  assert.deepEqual(sonuc.alintilar, ['“ortalama” — hız…sonuç']);
  assert.deepEqual(sonuc.zayifNoktalar, [{ ad: 'Değişim hızı', alinti: '"ortalama" - hız ... sonuç' }]);
  assert.equal(sonuc.atilan, 4);
});

test('Ders raporu 100 KB kötü niyetli girdileri 200 ms altında reddeder', () => {
  for (const metin of ['x'.repeat(100_000), '{'.repeat(100_000), '-\n'.repeat(50_000),
    ' '.repeat(99_999) + '{', '{"a":'.repeat(3_000)]) {
    const calistir = () => assert.throws(() => raporOku(metin));
    calistir();
    const bas = performance.now();
    calistir();
    assert.ok(performance.now() - bas < 200);
  }
});
