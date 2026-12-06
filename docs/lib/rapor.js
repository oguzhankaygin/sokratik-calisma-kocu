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

export function alintiNormali(metin) {
  return metin.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[‐‑‒–—―−]/g, '-')
    .replace(/\s+/g, ' ').trim();
}

function kirp(metin, sinir) {
  return Array.from(metin.trim()).slice(0, sinir).join('');
}

function alintiEslesir(alinti, not) {
  const parcalar = alintiNormali(alinti).split(/\.{3}|…/).map(parca => parca.trim()).filter(Boolean);
  let konum = 0;
  for (const parca of parcalar) {
    const bas = not.indexOf(parca, konum);
    if (bas === -1) return false;
    konum = bas + parca.length;
  }
  return parcalar.length > 0;
}

export function raporOku(metin, dersNotu = '') {
  if (typeof metin !== 'string' || metin.length > 16000) {
    throw new Error('JSON raporu en fazla 16.000 karakter olabilir.');
  }
  const not = alintiNormali(dersNotu.slice(0, 12000));
  for (const aday of jsonAdaylari(metin)) {
    let veri;
    try {
      veri = JSON.parse(aday);
    } catch {
      continue;
    }
    if (!veri || typeof veri.ozet !== 'string' || !veri.ozet.trim() ||
        typeof veri.sonraki_adim !== 'string' || !veri.sonraki_adim.trim()) continue;

    const alintilar = [];
    const zayifNoktalar = [];
    let atilan = [veri.alintilar, veri.zayif_noktalar].filter(dizi => dizi !== undefined && !Array.isArray(dizi)).length;
    for (const alinti of Array.isArray(veri.alintilar) ? new Set(veri.alintilar) : []) {
      if (alintilar.length === 3 || typeof alinti !== 'string' || !alintiEslesir(alinti, not)) atilan++;
      else alintilar.push(kirp(alinti, 240));
    }
    const gorulen = new Set();
    for (const oge of (Array.isArray(veri.zayif_noktalar) ? veri.zayif_noktalar : [])) {
      const { kavram, alinti } = oge ?? {};
      const ad = typeof kavram === 'string' ? kirp(kavram, 60) : '';
      const anahtar = ad.toLocaleLowerCase('tr');
      if (!ad || gorulen.has(anahtar) || zayifNoktalar.length === 3 ||
          typeof alinti !== 'string' || !alintiEslesir(alinti, not)) {
        atilan++;
      } else {
        gorulen.add(anahtar);
        zayifNoktalar.push({ ad, alinti: kirp(alinti, 240) });
      }
    }
    return {
      ozet: kirp(veri.ozet, 1200),
      sonrakiAdim: kirp(veri.sonraki_adim, 600),
      alintilar, zayifNoktalar, atilan,
    };
  }
  throw new Error('Geçerli bir rapor bulunamadı. Claude’dan “JSON raporu” iste ve yanıtı buraya yapıştır.');
}
