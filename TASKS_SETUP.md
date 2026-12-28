# Deutschbek — Vazifalar (v298)

## Admin
Profil → Admin panel → Vazifalar. Bitta DOCX, XLSX, matnli PDF, TXT yoki CSV faylni tanlang. Fayl matni qurilmaning o‘zida ajratiladi; asl hujjat boshqa xizmatga yuborilmaydi. Ajratilgan matnni tahrirlang, bo‘limlarni ochib tekshiring, foydalanuvchilarni belgilang, kerak bo‘lsa muddatni kiriting va yuborishni tasdiqlang.

Ichki shablon UTF-8 TXT sifatida yuklanadi va Word/Excel/PDF ko‘rinishida ham ishlatilishi mumkin. XLSX uchun har bo‘limni alohida varaq (masalan, `SO'ZLAR`, `TESTLAR`) yoki alohida sarlavha qatori bilan ajrating. Word jadvali uchun bir qator = bitta so‘z yoki savol. Masalan:

```text
MAVZU: Alltag
[DARS]
Ich stehe früh auf. — Men erta turaman.
[SO'ZLAR]
aufstehen | o‘rnidan turmoq | | Ich stehe früh auf. | Men erta turaman.
das Haus | uy | die Häuser
[GRAMMATIKA]
Ajraladigan fe'llar: Ich stehe früh auf.
[ZARUR GAPLAR]
Ich gehe zur Arbeit. | Men ishga boraman.
[MASHQLAR]
Ich ___ früh auf. | stehe
[TESTLAR]
Was bedeutet „Haus“? | uy | daraxt | mashina
```

Savol va to‘g‘ri javob orasida `|`, keyin xato variantlarni kiriting. `S: ...`, `T: ...`, `X: ...` shakli ham ishlaydi. Faqat lug‘at berilsa, kartochkalar, yozma mashqlar va testlar avtomatik tuziladi. AI xizmatiga bog‘liq emas. Matnli hujjatdagi bo‘lim va tarjimalarni admin tekshirishi kerak. Rasm, skanerlangan PDF/OCR, eski .doc/.xls va murakkab layout saqlanmaydi. Limit: 8 MB fayl, 100 sahifali PDF, 500 birlik/bo‘lim, 300 ming belgi. Word, Excel va PDF o‘qigichlari birinchi marta internet orqali yuklanadi.

## O‘quvchi
Pastki navigatsiya → Vazifalar. Lug‘at, kartochkalar, dars, grammatika, zarur gaplar, mashqlar va testlardan faylda borlari ko‘rinadi. Har bir bo‘limda natija saqlanadi. Test kamida 80% va qolgan bo‘limlar to‘liq bajarilganda vazifa tugallangan hisoblanadi. Javoblarni o‘qish va tuzatish mumkin — bu o‘rganish uchun, yopiq imtihon emas. Yuklangan materiallar va yuborilmagan javoblar hisobga bog‘langan IndexedDB’da saqlanadi. Internetda natijalar serverga sinxronlanadi. Nav belgisi bajarilmagan vazifalar sonini ko‘rsatadi; alohida OS push bildirishnomasi yo‘q.

## Supabase
`supabase_tasks_v298.sql` faqat yangi jadvallarni qo‘shadi. Mavjud `chat_is_admin()` tekshiruvi talab qilinadi. Vazifa + oluvchilar bir RPC tranzaksiyasida yaratiladi. RLS foydalanuvchilarga faqat o‘z vazifalari va natijalarini ko‘rsatadi. Admin sarlavha va muddatni tahrirlaydi, bekor qiladi/tiklaydi va natijalarni ko‘radi. Kontentni o‘zgartirish uchun yangi vazifa yarating (eski natijalar saqlanishi uchun). Bekor qilingan vazifa oflayn qurilmada internetga ulangandan keyin yo‘qoladi.

## Sinov
`node --test tests/*.test.cjs tests/*.test.js`
