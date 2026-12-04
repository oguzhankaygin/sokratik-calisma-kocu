# Ön test, oturum, son test

Aynı konuda doğrudan cevap ve Sokratik çalışma yöntemlerini kısa vadeli öğrenme kazanımı üzerinden karşılaştırmak için her katılımcı aynı sırayı izler.

1. Bir konu seç. Her iki gruba aynı konunun 10 soruluk ön testini ver. Yardım, not ve doğru yanıt açıklaması kullanmadan tamamlat.
2. Öğrencileri mümkünse rastgele iki gruba ata. Konu, çalışma hedefi, seviye, kaynaklar, Claude modeli ve oturum süresi iki grupta aynı olsun. Öğrencilerin test sorularını Claude’a göndermemesini iste.
   - **Doğrudan cevap grubu** için başlangıç isteği: “Bu konuyu düzeyime göre açıkla. Çözümü adım adım doğrudan göster ve örnek ver.”
   - **Sokratik grup** için sitedeki oturum metnini kullan. Koçun kapanışındaki mini quiz çalışmanın bir parçasıdır. İki grubun toplam çalışma süresini eşitle.
3. Oturumdan hemen sonra aynı konunun 10 soruluk son testini yardım veya not kullanmadan uygula. Aynı kazanımları farklı sorularla ölçer. Doğru yanıtları ve açıklamaları ancak son test bittikten sonra göster.

Her doğru yanıt 1 puan. Kazanım = son test puanı − ön test puanı (−10 ile +10 puan). Her katılımcı için anonim kimlik, konu, grup, ön test ve son test skorunu kaydet. Grup başına katılımcı sayısını, ön test ortalamasını ve ortalama kazanımı raporla. Eksik oturumları ve küçük örneklemi belirt. Testlerin güçlükleri ampirik olarak eşitlenmediği için küçük puan farklarını temkinli yorumla.

- [Türev ve değişim hızı](turev.json)
- [Temel veri yapıları](veri-yapilari.json)

JSON dosyalarında `on` ve `son` dizileri, her soru için `secenekler`, sıfır tabanlı doğru seçenek indeksi `dogru` ve `aciklama` bulunur. Sayfadaki bireysel akış grup ataması veya katılımcı verisi toplamaz.

## Kod mentörü deneme protokolü

Deneme üç veya dört hafta sürer.

1. Benzer güçlükte kısa Python veya JavaScript görevleri seç. İlk hafta öğrencinin kendi denemesini kayda geçirmesini ve ilk tamamladığı oturumu başlangıç noktası olarak kullanmasını iste.
2. Üç veya dört hafta boyunca her hafta en az iki oturum hedefle. Öğrenci önce kendi kodunu yazsın, çevrimdışı sorularla bir örnek girdiyi elle izlesin ve gerekirse Claude mentörünü kullansın. Bir oturumda birden fazla seviye kullanıldıysa, günlüğe eklemeden önce kullandığı en yüksek seviyeyi seçsin.
3. Her oturumda tarih, dil, konu, öğrencinin kendi öğrenme cümlesi, takıldığı kavramlar, varsa rapordaki kavram durumları ve ipucu seviyesi kaydedilsin. Haftalık olarak oturum sayısını, ortalama ipucu seviyesini ve en sık eksik kalan kavramları karşılaştır.
4. Son hafta benzer güçlükte yeni bir görev ver. Öğrenciden bir sınır durumunu ve koduna verdiği kararı yardım almadan açıklamasını iste. Haftalık eğilimi bu açıklama ve günlükteki örneklerle birlikte değerlendir. Eksik haftaları, değişen görev güçlüğünü ve oturum sayılarındaki farkları raporla. Öğrenci paylaşmayı seçerse Markdown günlüğünü kullan.
