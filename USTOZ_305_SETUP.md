# Deutschbek 305 — USTOZ 2.0

Profil → USTOZ · Guruhlarim → guruh → **8 bo‘limli kurs vazifalari**.
Oldingi vazifalar, tariflar va tanga boshqaruvi saqlangan.

* Guruh yoki tanlangan o‘quvchilar uchun daraja, ketma-ket dars raqami, mavzu, muddat va 8 majburiy bo‘lim.
* 30 yangi so‘z, 20 grammatika, 20 amaliy mashq, 10 Lesen, 2 tinglash matni + 10 Hören, 2 Schreiben, 5 Sprechen, 20 yakuniy savol.
* Lug‘at 7 mashq va ustozning so‘zma-so‘z tekshiruvidan iborat. Ot artikli va mavjud ko‘plik, diktant, kontekst, tarjima, kartochka, moslashtirish. Noto‘g‘ri so‘zlar keyingi yuboriladigan vazifaga, shaxsiy takrorlash jadvaliga kiritiladi (1, 3, 7, 14, 30 kun).
* Ustoz yozma ishni ilovada o‘qiydi, izoh va har band uchun qabul/qayta ishlash holatini belgilaydi; Sprechen yuzma-yuz tekshiriladi. Og‘zaki audio yozuv yuborish bu versiyada yo‘q.
* Yakuniy test avvalgi yetti bo‘lim tasdiqlanmaguncha serverda ham yopiq. 20 savoldan 14 to‘g‘ri javob talab qilinadi. Mashq bo‘limlarida barcha bandlar to‘g‘ri bajarilishi shart.
* Talaba Vazifalar bo‘limida kurs topshiriqlari, muddat va progressni ko‘radi. Yangi kurs vazifalari uchun alohida Web Push yo‘q; eski vazifa bildirishnomalari saqlanadi.
* A1 Akkusativ/Einkaufen tayyor original namuna. A1 (50), A2 (40), B1 (50), B2 (40) darslari va C1 (10 bob) mavjud Deutschbek materialidan tahrirlanadigan qoralama yaratadi. Ustoz yuborishdan oldin pedagogik mazmun, javoblar va variantlarni ko‘rib chiqishi kerak. Kitob mashqlari ko‘chirilmagan; tayyorlanish mavzulari va mashq uslublari moslashtirilgan.
* Hören va lug‘at diktanti qurilma TTS ovozidan foydalanadi. Qurilmada nemischa ovoz mavjud bo‘lishi kerak. Yangi kurs topshiriqlariga kirish, tekshirish va yuborish internet talab qiladi; javob qoralamalari qurilmada hisob bo‘yicha saqlanadi.

## Backend
Oldingi `supabase_ustoz_v303.sql` ustiga `supabase_ustoz_v305.sql` va `supabase_ustoz_v305_safe_options.sql`. Bu migratsiyalar alohida private jadval va aniq ruxsatli RPC yaratadi; amaldagi jadvallar va balanslar o‘zgarmaydi. Faqat ustoz o‘z guruhiga yozadi va baholaydi; faqat biriktirilgan o‘quvchi o‘z topshirig‘ini bajaradi. Yakuniy test javob kaliti o‘quvchi javobidan olib tashlanadi; testning o‘zi ham 7 bo‘lim tasdiqlanmaguncha berilmaydi. Kartochka va audio matnlari o‘quv materialidir — nazoratsiz test mutlaq ko‘chirishdan himoyalangan imtihon emas.

`node --test tests/*.test.cjs tests/*.test.js`
