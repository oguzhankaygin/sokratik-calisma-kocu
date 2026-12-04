export function* jsonAdaylari(metin) {
  // Bir başlangıca dışarıdan, dizgi dışında ulaşıldığında sonucu tekrar kullanılabilir.
  const bitisler = new Int32Array(metin.length);
  let deneme = 0;
  for (let bas = metin.indexOf('{'); bas !== -1 && deneme < 200; bas = metin.indexOf('{', bas + 1)) {
    deneme++;
    let sonraki = bas + 1;
    while (sonraki < metin.length && ' \t\r\n'.includes(metin[sonraki])) sonraki++;
    if (metin[sonraki] !== '"' && metin[sonraki] !== '}') continue;
    if (bitisler[bas] === 0) {
      const acik = [bas];
      let dizgi = false;
      for (let i = bas + 1; i < metin.length; i++) {
        const karakter = metin[i];
        if (dizgi && karakter === '\\') {
          i++;
        } else if (karakter === '"') {
          dizgi = !dizgi;
        } else if (!dizgi && karakter === '{') {
          if (bitisler[i] === -1) break;
          if (bitisler[i] > 0) i = bitisler[i] - 1;
          else acik.push(i);
        } else if (!dizgi && karakter === '}') {
          bitisler[acik.pop()] = i + 1;
          if (!acik.length) break;
        }
      }
      for (const konum of acik) bitisler[konum] = -1;
    }
    if (bitisler[bas] > 0) yield metin.slice(bas, bitisler[bas]);
  }
}

export function raporOku(metin, dersNotu = '') {
  if (typeof metin !== 'string' || metin.length > 16000) {
    throw new Error('JSON raporu en fazla 16.000 karakter olabilir.');
  }
  for (const aday of jsonAdaylari(metin)) {
    let veri;
    try {
      veri = JSON.parse(aday);
    } catch {
      continue;
    }
    if (!veri || typeof veri.ozet !== 'string' || !veri.ozet.trim() ||
        typeof veri.sonraki_adim !== 'string' || !veri.sonraki_adim.trim() ||
        !Array.isArray(veri.alintilar) || !veri.alintilar.every(alinti => typeof alinti === 'string')) continue;

    const alintilar = [...new Set(veri.alintilar.filter(alinti => alinti.trim()))];
    const dogrulanan = alintilar.filter(alinti => dersNotu.includes(alinti));
    return {
      ozet: Array.from(veri.ozet.trim()).slice(0, 1200).join(''),
      sonrakiAdim: Array.from(veri.sonraki_adim.trim()).slice(0, 600).join(''),
      alintilar: dogrulanan.slice(0, 3).map(alinti => Array.from(alinti).slice(0, 240).join('')),
      dogrulanmayan: alintilar.length - dogrulanan.length,
    };
  }
  throw new Error('Geçerli bir rapor bulunamadı. Claude’dan “JSON raporu” iste ve yanıtı buraya yapıştır.');
}
