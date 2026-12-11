# Sokratik Ders Çalışma Koçu

Öğrencinin sorular ve kademeli ipuçlarıyla kendi yanıtını kurmasına yardımcı olan statik çalışma aracı. Ön ve son test, aynı konudaki kısa vadeli kazanımı puan olarak gösterir.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/sokratik-calisma-kocu/)

Telefonda tarayıcı menüsündeki **Ana ekrana ekle** (iPhone’da Paylaş → Ana Ekrana Ekle) seçeneğiyle uygulama gibi açabilirsin; bir kez açıldıktan sonra internetsiz de çalışır.

## Nasıl çalışır?

1. **Çevrimdışı çalışma planı.** Konu, seviye, hedef ve süreyi gir. Uygulama çalışma ve mola bloklarını, hedefe göre kendine soracağın soruları ve Feynman adımlarını üretir. İnternete bağlı ilk ziyarette statik dosyalar önbelleğe alındıktan sonra sayfa ve testler çevrimdışı yeniden açılabilir.
2. **Claude’da aç.** İstersen sekiz alan şablonundan birini seç ve ders notu ekle. Düğme Türkçe koçluk talimatını kopyalar ve yeni bir Claude sekmesi açar. Hazır metni kendi Claude hesabındaki sohbete yapıştır. **Kalıcı kullanım** sekmesinden Claude Projects için tekrar kullanılabilir proje talimatını kopyalayabilirsin.
3. **Claude’un yanıtını yapıştır.** Mini quizden sonra Claude’dan “JSON raporu” iste. Raporu yapıştırınca site özet ve sonraki adımı gösterir, ders notunda birebir bulunan alıntıları doğrular.

**Kendini sına** sekmesinde bir konunun 10 soruluk ön testini çöz, aynı konu üzerinde çalış ve 10 soruluk son testi tamamla. Sayfa iki skoru ve aralarındaki puan farkını gösterir. İki testin açıklamaları son testten sonra açılır. Karşılaştırmalı uygulama için [ölçme protokolüne](degerlendirme/README.md) bak.

## İlerleme

1. **Kendini sına** bölümünde ön veya son testi bitir ve sonucunu **İlerlemeye kaydet**. İki testi de bitirdikten sonra aynı konuda yeni bir ön test başlatabilirsin. **Oturum kur** bölümünde konu ve ders notuyla birlikte Claude raporunu gösterip kaydedebilir, **İlerleme** sekmesinde puan ve takıldığın kavramlarla öz değerlendirme ekleyebilirsin.
2. **İlerleme** sekmesinde konuyu seç. Türkçe büyük/küçük harf ve boşluk farkları aynı konu altında toplanır. Grafik her puan kaynağını ayrı bir çizgide gösterir. Test puanı 100 üzerinden gösterilir. Öz değerlendirme puanı isteğe bağlıdır, Claude raporu puansızdır.
3. Alt kavram tablosu yanlış/görülme sayısını ve son üç kayıttaki eğilimi gösterir. Eğilim için bu aralıkta kavramın ilk ve son yanlış oranı karşılaştırılır. İki gözlemden azsa **Yetersiz veri** görünür. Tekrar önceliği toplam yanlış sayısına son üç kayıttaki yanlışların iki katını ekler. Testte her soru bir gözlemdir. Öz değerlendirmedeki takılmalar ve Claude raporundaki alıntısı ders notuyla eşleşen zayıf noktalar birer zorlanma olarak sayılır. Bu iki kaynak kavrama verilen doğru yanıtları ölçmez.
4. Öncelikli en çok iki kavramın sorularını ve Feynman adımlarını çevrimdışı aç veya **Bu kavramlarla Claude’da aç** ile odaklı bir oturum başlat. Claude’un sonraki adımının rapor biçimi denetlenir. Alıntı eşleşmesi, önerinin doğruluğunu ölçmez.
5. **İlerleme verilerini yönet** bölümünde kalıcı tarayıcı kaydını açabilir, JSON yedeği indirebilir veya ekleyebilirsin. Yedekler kayıt kimliğine göre birleştirilir. **Markdown indir** ve **Raporu yazdır** tüm kayıtlı konuları kapsar. **İlerlemeyi sil** ilerleme kayıtlarını bu sayfadan ve tarayıcıdan kaldırır. Her yedek en fazla 1.000 kayıt ve 2.000.000 karakter içerebilir.

Eski skor kayıtlarında soru yanıtları ve kavram etiketleri bulunmadığı için bunlar ilerlemeye otomatik taşınmaz. Aynı test setini yeniden çözmek soruları hatırlamanı da ölçebilir.

## Kod mentörü

1. **Kod mentörü** sekmesinde Python veya JavaScript seç. Problemi kendi cümlelerinle yaz, en fazla 20.000 karakterlik kodunu ve denemeni ekle. Varsa hata mesajını yapıştır.
2. **Çevrimdışı kontrol et** ile ilgili satırlara ilişkin soruları incele. Küçük bir girdiyle izleme tablosunu doldur.
3. İstersen ipucu seviyesini seç ve **Claude’da aç** ile hazırlanan istemi kendi Claude hesabında kullan. Seviye 1 soru, seviye 2 kavram ipucu, seviye 3 hatanın satırı ve kavramı içindir. Oturum bitince “JSON raporu” iste ve **Claude yanıtını yapıştır** bölümünde aç. Sayfa alıntıları kaynak kod ve satır numarasıyla denetler, atılan öğeleri ve gizlenen kod alanlarını sayar.
4. Bugün ne öğrendiğini ve takıldığın kavramları kendi ifadelerinle günlüğe ekle. Günlük, seçili dil ve ipucu seviyesiyle birlikte varsa doğrulanmış raporun kavram durumlarını kaydeder. ISO hafta özetinde oturum sayısı, ortalama ipucu ve tekrarlayan eksikler yer alır.
5. Kalıcı kayıt istiyorsan **Günlüğümü bu tarayıcıda sakla** seçeneğini işaretle. **Verilerimi sil** günlük kayıtlarını temizler. JSON yedeği yüklemek geçerli yeni kayıtları günlüğe ekler. Markdown günlüğü öğretmeninle paylaşabilirsin.

### Gerekli bilgiler

Dil, problem tanımı, kendi kodun, denemen ve ipucu seviyesi oturumu başlatmak için yeterli. Çevrimdışı kontrol ve günlük için hesap, API anahtarı veya ek hizmet gerekmez. Claude sohbeti için internet bağlantısı ve kendi Claude hesabın gerekir.

Çevrimdışı kontrol kodu çalıştırmadan basit belirteç kurallarıyla olası sorunları işaretler. Karmaşık kapsamları ve dil yapılarını tam çözümlemez. Claude raporundaki kod gizleme sezgiseldir. Günlükte kaynak kod, hata mesajı veya sohbet metni yerine öğrenme notları ve kavram durumları saklanır. Daha düşük ipucu ortalamasını benzer güçlükteki görevlerde bağımsızlık göstergesi olarak yorumla. [Kod mentörü deneme protokolü](degerlendirme/README.md#kod-mentörü-deneme-protokolü)

## Kayıttan soru

1. **Kayıttan soru** sekmesine ders kaydının transkriptini veya ders notunu yapıştır. UTF-8 kodlu **.txt**, **.vtt** ve **.srt** dosyaları da seçebilirsin. **Örnek kayıt**, kurgusal bir ısı yalıtımı dersini yükler.
2. Seviyeyi ve 1–20 arasında soru sayısını seçip **Soru kağıdı oluştur** düğmesine bas. Uygulama metindeki tanımları, tekrarları ve bağlaçları çevrimdışı inceler. Elinde yeterli malzeme varsa tanım, neden, sıra, karşılaştırma, örnek, boşluk doldurma ve yansıma soruları üretir.
3. Her sorunun altına kendi cevabını yaz. Takılırsan önce yön, ardından anahtar sözcük ipucu açabilirsin. **Kaynakla karşılaştır** ilgili parçayı ve değindiğin ya da atladığın terimleri gösterir.
4. İstersen **Soru kağıdımı ve cevaplarımı bu tarayıcıda sakla** seçeneğini aç. Son oluşturulan kağıdın metni, ayarları ve cevapları bu tarayıcıda saklanır. Seçeneği kapattığında bu kayıt silinir.
5. Yazdırma ve Markdown çıktısında cevap yerleri boştur. Kaynak parçaları en sondaki **Cevap anahtarı** bölümündedir. **Claude’da aç**, soruları tek tek soran ve sonraki soruyu cevabına göre ayarlayan Sokratik istemi kopyalar. Bu adım internet ve kendi Claude hesabını gerektirir.

Kayıt en fazla 100.000 karakter olabilir. Araç ses dosyasını metne dönüştürmez. Kısa veya dağınık notlardan daha az soru çıkabilir. Terim eşleşmesi ve metin benzerliği yaklaşık göstergelerdir. Bir cevaba puan verilmez.

## Gizlilik

Site form verilerini sunucuya göndermez. Claude’a yapıştırdığın metin ve eklediğin notlar Claude ile paylaşılır. Uygulama kaynak kodu ve Claude raporunun ham metnini kalıcı olarak saklamaz. Skorlar, konu ilerlemesi ve öğrenme günlüğü kendi saklama seçeneklerini işaretlersen bu tarayıcının localStorage alanına yazılır. Seçeneği kapatınca ilgili kalıcı kayıt kaldırılır. **Skorları temizle** hem açık sayfadaki hem tarayıcıdaki skorları siler.

## Sınırlamalar

- Claude konuşmanın süresini ölçmez. Süreyi sen takip edip koça bildirirsin.
- Claude’un talimatları izlemesi ve yanıtlarının doğruluğu garanti edilemez. Rapor doğrulaması şemayı ve alıntı eşleşmesini denetler.
- Ön ve son test puanlarının farkı kısa vadeli bir göstergedir. Tek kişinin skoruyla yöntemler arasında nedensel sonuç çıkarılamaz.
- Çevrimdışı yeniden açılış, tarayıcının Service Worker ve önbellek desteğine bağlıdır. Claude sohbeti için bağlantı gerekir.

## Katkı

GitHub Pages kaynağını depo kökündeki `docs/` olarak seç. Kurulum, derleme ve API anahtarı gerekmez. Yerel tarayıcı önizlemesinde `docs/` dizinini bir statik HTTP sunucusunun kökü olarak kullan. ES modülleri tarayıcıda HTTP üzerinden yüklenir.

```sh
node --test tests/
for dosya in docs/*.js docs/lib/*.js; do node --check "$dosya" || exit 1; done
```

Soru setlerini düzenlerken `degerlendirme/` ve Pages tarafından sunulan `docs/degerlendirme/` JSON kopyalarını eşleştir. Tarayıcıya dağıtılan dosyalar değiştiğinde `docs/sw.js` içindeki önbellek sürümünü artır. Kod MIT lisanslıdır.
