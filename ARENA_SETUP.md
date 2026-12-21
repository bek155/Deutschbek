# Deutschbek Arena v273
## Faollashtirish
**Deutschbek ishlayotgan Supabase loyihasida migratsiyalar, lug‘at bazasi va avtomatik yakunlash yoqilgan (21.12.2026).** Quyidagi qadamlar faqat yangi bazaga o‘rnatishda kerak.
GitHub Pages mahalliy mashqlarni backend talab qilmasdan ishga tushiradi. Onlayn rejim uchun Supabase loyihasida administrator sifatida SQL Editor orqali quyidagi fayllarni ketma-ket bajaring:
1. `supabase_arena.sql`
2. `arena_seed_a1.sql`, `arena_seed_a2.sql`, `arena_seed_b1.sql`, `arena_seed_b2.sql`, `arena_seed_c1.sql`, `arena_seed_asaka.sql` (tartib muhim emas).
3. `supabase_arena_hardening.sql`
4. `supabase_arena_cron.sql`
Migratsiya yangi private schema yaratadi; profiles, account_wallet, tokenlar va mavjud jadval yozuvlarini o'zgartirmaydi. Savollar kursning v272 dagi ishonchli lug'atidan olingan; 441 Asaka mashqi qamrab olingan (yangi so‘z va mavjud takrorlash so‘zlari). Onlayn rejim hozir nemischa-o'zbekcha test bilan ishlaydi; qolgan turlar mahalliy. Qulflangan darslarga ruxsat tekshiriladi. Foydalanuvchi JWT orqali autentifikatsiya qilinadi; mehmon faqat mahalliy mashqlarni ishlatadi.
## Sinov
- Ikki alohida elektron pochtali hisob bilan tizimga kiring.
- Asaka Kapitel 1: 10 savol, 10 s, yopiq, 2 a’zo. Birinchi hisob xona yaratsin; ikkinchisi taklif kodi orqali qo'shilsin.
- Xona egasi boshlasin. Ikki ekran savol indeksini va vaqtni taqqoslasin, faqat bitta javob yuborilsin.
- Ikkinchi foydalanuvchi host RPC va boshqa xona state RPC orqali ruxsatsiz so'rov olmasligi kerak. Mijozga javob indeksi yuborilmaydi; ball DB vaqti asosida aniqlanadi.
- Bir savolga qayta RPC yuborilganda birinchi javob saqlanadi; natijani qayta ochish ballni ikki marta bermaydi.
- Birinchi hisob chiqsa kutish xonasida egalik o'tadi; faol turnir server jadvali bo'yicha davom etadi. Internet uzilib qaytsa kod bilan yana kirish mumkin.
- Ikki sun’iy autentifikatsiyalangan identifikator bilan server SQL sinovi rollback tranzaksiyasida o‘tdi: bir xil savol, noto‘g‘ri javob, vaqt chegarasi, ruxsatsiz kirish, takroriy javob va mukofotlar, tarix. Haqiqiy ikki hisob bilan brauzer sinovi va parallel 10–50 ishtirokchi yuklama sinovi hali bajarilmagan.
## Chegaralar
Mahalliy ball va rekord faqat shu qurilmada, hisob bo'yicha saqlanadi. Token, olmos, muz yoki XP mukofotlari berilmaydi. Onlayn reyting Arena ballari bo'yicha alohida; turnir natijasi davlat vaqtiga ko'ra Tashkent kun/hafta/oy kesimida saralanadi. Onlayn holat 1 soniyalik autentifikatsiyalangan RPC polling orqali yangilanadi (Supabase Realtime WebSocket hali ulanmagan). Xonada hamma uzilib ketsa, pg_cron har daqiqada muddati tugagan turnirlarni yakunlaydi. Kunlik/haftalik alohida avtomatik turnirlar hozircha mavjud emas. Qasddan kelishilgan o'yinlar va javobni tashqi lug'atda qidirish to'liq oldini olinmaydi. Arena jadvallari private sxemada RLS bilan yopilgan; public RPC endpointlar invoker, ichki funksiyalar autentifikatsiya va a'zolikni tekshiradi. To‘g‘ridan-to‘g‘ri jadvalga foydalanuvchi ruxsati berilmagan.
