# Deutschbek Arena v273
## Faollashtirish
GitHub Pages mahalliy mashqlarni backend talab qilmasdan ishga tushiradi. Onlayn rejim uchun Supabase loyihasida administrator sifatida SQL Editor orqali quyidagi fayllarni ketma-ket bajaring:
1. `supabase_arena.sql`
2. `arena_seed_a1.sql`, `arena_seed_a2.sql`, `arena_seed_b1.sql`, `arena_seed_b2.sql`, `arena_seed_c1.sql`, `arena_seed_asaka.sql` (tartib muhim emas).
Migratsiya yangi private schema yaratadi; profiles, account_wallet, tokenlar va mavjud jadval yozuvlarini o'zgartirmaydi. Savollar kursning v272 dagi ishonchli lug'atidan olingan; 441 Asaka mashqi qamrab olingan (yangi so‘z va mavjud takrorlash so‘zlari). Onlayn rejim hozir nemischa-o'zbekcha test bilan ishlaydi; qolgan turlar mahalliy. Qulflangan darslarga ruxsat tekshiriladi. Foydalanuvchi JWT orqali autentifikatsiya qilinadi; mehmon faqat mahalliy mashqlarni ishlatadi.
## Sinov
- Ikki alohida elektron pochtali hisob bilan tizimga kiring.
- Asaka Kapitel 1: 10 savol, 10 s, yopiq, 2 a’zo. Birinchi hisob xona yaratsin; ikkinchisi taklif kodi orqali qo'shilsin.
- Xona egasi boshlasin. Ikki ekran savol indeksini va vaqtni taqqoslasin, faqat bitta javob yuborilsin.
- Ikkinchi foydalanuvchi host RPC va boshqa xona state RPC orqali ruxsatsiz so'rov olmasligi kerak. Mijozga javob indeksi yuborilmaydi; ball DB vaqti asosida aniqlanadi.
- Bir savolga qayta RPC yuborilganda birinchi javob saqlanadi; natijani qayta ochish ballni ikki marta bermaydi.
- Birinchi hisob chiqsa kutish xonasida egalik o'tadi; faol turnir server jadvali bo'yicha davom etadi. Internet uzilib qaytsa kod bilan yana kirish mumkin.
- 2, 10, 50 ishtirokchida yuklama sinovi, SQL testlari va ikki haqiqiy hisob sinovi hali bajarilmagan.
## Chegaralar
Mahalliy ball va rekord faqat shu qurilmada, hisob bo'yicha saqlanadi. Token, olmos, muz yoki XP mukofotlari berilmaydi. Onlayn reyting Arena ballari bo'yicha alohida; turnir natijasi davlat vaqtiga ko'ra Tashkent kun/hafta/oy kesimida saralanadi. Onlayn holat 1 soniyalik autentifikatsiyalangan RPC polling orqali yangilanadi (Supabase Realtime WebSocket hali ulanmagan). Xonada hamma uzilib ketsa, natija keyingi state so'rovida yakunlanadi; cron yo'q. Kunlik/haftalik alohida avtomatik turnirlar hozircha mavjud emas. Qasddan kelishilgan o'yinlar va javobni tashqi lug'atda qidirish to'liq oldini olinmaydi. Supabase loyiha administratoriga kirish huquqisiz migratsiya bajarilmagan. Ishlatishdan avval test loyihasida tekshiring.
