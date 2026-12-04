-- 4 Aralık 2026 fiyat listesi: üyelik politikası, kafe ve kırtasiye ürünleri
-- Kaynak: "Pusula — Fiyat Listesi" tablosu (Üyelik, Kafe, Kırtasiye sekmeleri)

-- ---------- Üyelik paketleri ----------
update packages set price = 200, web_badge = 'AÇILIŞ AYINDA ÜCRETSİZ', web_blurb = 'Kapanışa kadar · açılış ayında ücretsiz'
  where code = 'tek_giris';

update packages set price = 5000, discountable = true, web_badge = 'İLK AY 4.000 ₺', web_highlight = false,
  web_blurb = 'İlk ay 4.000 ₺, sonra ayda 5.000 ₺',
  web_features = array['30 gün sınırsız giriş','Odak''ta masa rezervasyonu','Her gün 1 çay ya da filtre kahve','Ayda 7 gün dondurma hakkı']
  where code = 'aylik';

update packages set price = 35000, web_badge = 'EN AVANTAJLI', web_highlight = true,
  web_blurb = 'Ayda yaklaşık 2.917 ₺ · 10 taksit'
  where code = 'yillik';

update packages set price = 45000, web_blurb = 'Ayrı ayrı 50.000 ₺ · 5.000 ₺ avantaj'
  where code = 'hedef';

update packages set price = 15000, name = 'Deneme kulübü (sezonluk)', web_blurb = 'Kütüphane girişi dahil değil'
  where code = 'sezon_kulup';

-- Sabah ve akşam paketleri şimdilik yok
update packages set on_sale = false, web_visible = false where code in ('sabah','aksam_uyeligi');

-- İlk ay 4.000 ₺ = aylık pakette %20 (açılış öncesi %10 indiriminin yerine)
update settings set value = (
  select jsonb_agg(d) from (
    select jsonb_build_object('code','ilk_ay','label','İlk ay 4.000 ₺','pct',20,'packages',jsonb_build_array('aylik')) d
    union all
    select d from settings s, jsonb_array_elements(s.value) d where s.key = 'discounts' and d->>'code' not in ('acilis','ilk_ay')
  ) x)
  where key = 'discounts';

update settings set value = jsonb_set(jsonb_set(value, '{banner,text}', to_jsonb('Açılış ayında tek giriş ücretsiz, aylık pakette ilk ay 4.000 ₺.'::text)),
  '{banner,link_text}', to_jsonb('Ön kayıt ol'::text))
  where key = 'site';

-- ---------- Ürünler: mevcutları güncelle ----------
update products set name = 'Çay (ince belli)', price = 15, sort = 1 where name = 'Çay' and category = 'bar';
update products set price = 60, sort = 5 where name = 'Filtre kahve' and category = 'bar';
update products set price = 70, sort = 7 where name = 'Americano' and category = 'bar';
update products set price = 80, sort = 8 where name = 'Latte' and category = 'bar';
update products set name = 'Su (0,5 L)', price = 10, sort = 13 where name = 'Su' and category = 'bar';
update products set on_sale = false, web_visible = false
  where name in ('Soğuk içecek','Paketli atıştırmalık (küçük)','Paketli atıştırmalık (büyük)');

update products set price = 3, sort = 1 where name = 'Fotokopi s/b A4' and category = 'fotokopi';
update products set sort = 3 where name = 'Fotokopi s/b A4 (50+ sayfa)' and category = 'fotokopi';
update products set name = 'Fotokopi renkli A4', price = 10, member_price = 8, sort = 4 where name = 'Renkli A4' and category = 'fotokopi';
update products set name = 'Tarama', price = 5, sort = 7 where name = 'Tarama' and category = 'fotokopi';
update products set price = 40, sort = 8 where name = 'Spiral cilt' and category = 'fotokopi';

update products set on_sale = true, sort = 1 where name = 'Optik form' and category = 'kirtasiye';
update products set sort = 3 where name = 'Kurşun kalem' and category = 'kirtasiye';
update products set sort = 4 where name = 'Silgi' and category = 'kirtasiye';
update products set price = 15, sort = 8 where name = 'Tükenmez kalem' and category = 'kirtasiye';
update products set sort = 9 where name = 'Fosforlu kalem' and category = 'kirtasiye';
update products set name = 'Yapışkanlı not kağıdı', price = 40, sort = 10 where name = 'Yapışkan not' and category = 'kirtasiye';
update products set sort = 17 where name = 'Kulak tıkacı' and category = 'kirtasiye';

-- ---------- Ürünler: yeniler ----------
insert into products(name, category, price, member_price, unit, on_sale, web_visible, track_stock, stock, sort)
select v.name, v.category::product_category, v.price, null, v.unit, v.on_sale, v.web_visible, v.track_stock, case when v.track_stock then 0 end, v.sort
from (values
  -- Bar: sıcak içecekler
  ('Çay (büyük kupa)','bar',25,'adet',true,true,false,2),
  ('Bitki çayı','bar',35,'adet',true,true,false,3),
  ('Hazır kahve (3''ü 1 arada)','bar',35,'adet',true,true,false,4),
  ('Espresso','bar',55,'adet',true,true,false,6),
  ('Cappuccino','bar',80,'adet',true,true,false,9),
  ('Türk kahvesi','bar',55,'adet',false,false,false,10),
  ('Sıcak çikolata','bar',75,'adet',true,true,false,11),
  ('Salep','bar',75,'adet',true,true,false,12),
  -- Bar: soğuk içecekler (dolapsız)
  ('Maden suyu','bar',20,'adet',true,true,true,14),
  ('Meyve suyu (küçük kutu)','bar',30,'adet',true,true,true,15),
  ('Kutu meşrubat','bar',50,'adet',true,true,true,16),
  -- Paketli atıştırmalık
  ('Gofret','atistirmalik',20,'adet',true,true,true,3),
  ('Küçük çikolata','atistirmalik',30,'adet',true,true,true,4),
  ('Paketli kek','atistirmalik',25,'adet',true,true,true,5),
  ('Bisküvi / kraker','atistirmalik',30,'adet',true,true,true,6),
  ('Kuruyemiş (küçük paket)','atistirmalik',50,'adet',true,true,true,7),
  ('Protein / enerji bar','atistirmalik',70,'adet',true,true,true,8),
  ('Sakız','atistirmalik',15,'adet',true,true,true,9),
  -- Anlaşmalı kafeden (2. aşama: alış fiyatı gelince fiyat girilip satışa açılacak)
  ('Poğaça','atistirmalik',0,'adet',false,false,false,20),
  ('Simit','atistirmalik',0,'adet',false,false,false,21),
  ('Kurabiye','atistirmalik',0,'adet',false,false,false,22),
  ('Dilim kek','atistirmalik',0,'adet',false,false,false,23),
  ('Tost','atistirmalik',0,'adet',false,false,false,24),
  ('Sandviç','atistirmalik',0,'adet',false,false,false,25),
  -- Fotokopi ve baskı
  ('Fotokopi s/b A4 (çift yüz)','fotokopi',5,'sayfa',true,true,false,2),
  ('Çıktı s/b A4','fotokopi',4,'sayfa',true,true,false,5),
  ('Çıktı renkli A4','fotokopi',12,'sayfa',true,true,false,6),
  ('Laminasyon A4','fotokopi',25,'adet',false,false,false,9),
  -- Kırtasiye
  ('Sınav seti (2 kurşun kalem, silgi, kalemtıraş)','kirtasiye',40,'adet',true,true,true,2),
  ('Kalemtıraş','kirtasiye',15,'adet',true,true,true,5),
  ('Uçlu kalem','kirtasiye',50,'adet',true,true,true,6),
  ('Kalem ucu (tüp)','kirtasiye',20,'adet',true,true,true,7),
  ('Spiralli defter A4','kirtasiye',80,'adet',true,true,true,11),
  ('Küçük not defteri','kirtasiye',40,'adet',true,true,true,12),
  ('Şeffaf dosya (10''lu)','kirtasiye',30,'paket',true,true,true,13),
  ('Cetvel','kirtasiye',15,'adet',true,true,true,14),
  ('A4 kağıt (10 yaprak)','kirtasiye',10,'paket',true,true,true,15),
  ('Kablolu kulaklık','kirtasiye',100,'adet',true,true,true,16)
) as v(name, category, price, unit, on_sale, web_visible, track_stock, sort)
where not exists (select 1 from products p where p.name = v.name and p.category = v.category::product_category);
