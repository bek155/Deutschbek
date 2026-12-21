# Deutschbek Arena v274
## Faol holat
Deutschbek ishlayotgan Supabase loyihasida v273 va v274 migratsiyalari qo‘llangan. Eski jadvallar o‘zgartirilmagan. A1–C1 va Asaka uchun 21 505 ta lug‘at yozuvi hamda 1 332 ta dars savoli yuklangan.
## Yangi bazaga o‘rnatish
1. `supabase_arena.sql`
2. `arena_seed_a1.sql`, `arena_seed_a2.sql`, `arena_seed_b1.sql`, `arena_seed_b2.sql`, `arena_seed_c1.sql`, `arena_seed_asaka.sql`
3. `supabase_arena_hardening.sql`
4. `supabase_arena_cron.sql`
5. `supabase_arena_v274.sql`
6. `arena_seed_grammar_v274.sql`
7. `supabase_arena_mistakes_v274.sql`
V274 migratsiyalarini v273 dan keyin bir marta qo‘llang.
## Onlayn imkoniyatlar
- Aralash, nemischa–o‘zbekcha, teskari, audio, yozma, artikel, artikel bo‘sh joyi, ikki juftlik moslashtirish va dars/grammatika savollari.
- A’zolikka bog‘langan RLS bilan himoyalangan Supabase Realtime signal jadvali; savollar va natijalar faqat autentifikatsiyalangan RPC bilan olinadi. WebSocket uzilganda polling davom etadi, socket qayta ulanadi.
- Server vaqti, 50 ballgacha, bitta javob, takroriy mukofotga qarshi unique kalit. Reyting balli mavjud tokenlardan alohida.
- Xona egasi 90 soniya faol bo‘lmasa, faol a’zoga boshqaruv o‘tadi. Faol xonaga qaytish tugmasi mavjud.
- Kunlik turnir 19:00 (20 savol), haftalik yakshanba 20:00 (30 savol); Toshkent vaqti, Asaka Kapitel 1, 15 soniya, 2–50 ishtirokchi. Xona ro‘yxatdan o‘tishda yaratiladi; kamida 2 a’zo bo‘lmasa bekor qilinadi. Cron har 10 soniyada tekshiradi.
- Tugallangan turnirdagi xatolar serverda saqlangan javob/savol natijalaridan olinadi va mahalliy takrorlashga beriladi.
## Sinovlar
- 9 rejim, 180 javob, duplicate javob va reward, ruxsatsiz start va RLS signal, 50 a’zo, natija va xatolar: rollback tranzaksiyasida o‘tdi.
- Kunlik/haftalik auto-start/finish, host timeout, resume rollback tranzaksiyasida o‘tdi.
- 7 parallel SQL sessiyasi orqali 49 yangi sintetik identifikator + xona egasi: 50 a’zo, 50 savol, vaqtinchalik xona o‘chirildi.
- Brauzerda ikkita haqiqiy login va 50 alohida WebSocket mijoz bilan end-to-end sinovi hali bajarilmagan. SQL sinovi haqiqiy tarmoq yuki o‘rnini bosmaydi.
## Chegaralar
Audio qurilmadagi yoki ilovadagi nemischa talaffuzdan foydalanadi; to‘g‘ri tarjima serverda saqlanadi. Grammatika savoli dars bankida yetarli bo‘lmasa server mavjud sonini ko‘rsatadi; Asaka aralash rejimida grammatika o‘rniga lug‘at savoli chiqishi mumkin. Bo‘sh joy rejimi artikel to‘ldirishga asoslangan. Ommaviy lug‘at materiallaridan javob qidirish yoki kelishilgan o‘yinlarni butunlay bloklash imkonsiz; sertifikatlangan proktorlik emas. Mahalliy natija faqat qurilmada, onlayn ball esa serverda saqlanadi. Token, olmos, XP va muzga ta’sir qilmaydi.
