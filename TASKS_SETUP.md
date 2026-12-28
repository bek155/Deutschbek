# Deutschbek — Vazifalar (v300)

## Admin
Profil → Admin panel → Vazifalar. Bitta DOCX, XLSX, matnli PDF, TXT yoki CSV faylni tanlang. Eski formatdagi [Akkusativ Word namunasi](course/Akkusativ-v299.docx) admin sahifasidan ham yuklanadi. Matn qurilmada ajratiladi; admin yuborishdan oldin barcha bo‘lim va javoblarni ko‘rib chiqadi, tanlangan foydalanuvchilar va ixtiyoriy muddatni belgilaydi. Word namunasini yaratish: `python tools/make_akkusativ_v299.py`.

Yangi yetti bosqichli format:

```text
MAVZU: Akkusativ
[DARS]
Akkusativ: Wen? Was? der → den.
[GRAMMATIK TEST]
Ich sehe ___ Mann. | den | der | dem | Izoh: Maskulin der → den.
[SO'ZLAR]
der Mann | erkak | die Männer | Ich sehe den Mann. | Men erkakni ko‘ryapman.
das Haus | uy | die Häuser
[MASHQLAR]
Ich sehe ___ Mann. | den
[GAP TUZISH]
ich / gestern / haben / ein / wichtig / Auftrag / schnell / erledigen | Ich habe gestern schnell einen wichtigen Auftrag erledigt. | Muqobil: Gestern habe ich schnell einen wichtigen Auftrag erledigt. ;; Ich habe gestern einen wichtigen Auftrag schnell erledigt. | Yordam: haben + Partizip II | Izoh: haben ikkinchi o‘rinda, Partizip II oxirida | Mavzu: Perfekt va Akkusativ
[XATOLARNI TUZATISH]
Ich haben ein Hund. | Ich habe einen Hund. | Izoh: ich habe; einen Hund. | Mavzu: Akkusativ
[GAPNI O‘ZGARTIRISH]
Ich kaufe einen Apfel. → Perfekt | Ich habe einen Apfel gekauft. | Mavzu: Perfekt
[SCHREIBEN]
Kecha nima qilganingiz haqida 4–6 ta gap yozing. | Perfekt, Akkusativ, imlo
[YAKUNIY TEST]
Was bedeutet „Haus“? | uy | daraxt | mashina
```

Kartochka va moslashtirish uchun qo‘shimcha ma’lumot yozish shart emas. Eski `[GRAMMATIKA]`, `[ZARUR GAPLAR]`, `[TESTLAR]` markerlari ham ishlaydi. Word jadvali: har qator bitta so‘z yoki savol; XLSX uchun bo‘limlarni varaq yoki sarlavha bilan ajrating. `S:`, `T:`, `X:` formatlari ham ishlaydi. Faqat lug‘at bo‘lsa mashqlar va test avtomatik yaratiladi. Skaner PDF/OCR, eski .doc/.xls va murakkab layout saqlanmaydi. Limit: 8 MB, 100 PDF sahifa, 500 birlik/bo‘lim, 300 000 belgi. Word/Excel/PDF o‘qigichlari birinchi marta internetdan yuklanadi.

## O‘quvchi va token
Pastki navigatsiya → Vazifalar. Yangi standart: tushuntirish → grammatik test → so‘zlar → kartochkalar → sherigini top → Samarali mashqlar → yakuniy test. Grammatik va yakuniy testlarning har biridan kamida 80%, qolgan bo‘limlarni to‘liq bajarish kerak. Kartochkada tarjimani yozish va moslashtirishda: +3 / −1; grammatik/yakuniy test: +5 / −1. Har bir savol yoki juftlik uchun to‘g‘ri mukofot va xato jarimasi bir martadan hisoblanadi, takrorlab token yig‘ish yo‘q. Mavjud hamyonning −100 minimal chegarasi va amal qilish qoidalari saqlanadi. Mashqlar va lug‘at ro‘yxatiga alohida mukofot berilmaydi. Natijalar, jumladan, joriy bo‘lim va savol, hisobga bog‘langan IndexedDB’da saqlanadi; oflayn urinishning tokeni internetda server tasdiqlagach hisoblanadi.

### Samarali mashqlar — 4 ichki bo‘lim
Gap tuzish (eski `[MASHQLAR]` va yangi `[GAP TUZISH]`), xatolarni tuzatish (`[XATOLARNI TUZATISH]`), gapni o‘zgartirish (`[GAPNI O‘ZGARTIRISH]`), Schreiben (`[SCHREIBEN]`). Uchta yopiq tur Word jadvalida `Savol | To‘g‘ri javob | Muqobil: variant ;; variant | Yordam: ... | Izoh: ... | Mavzu: ...` shaklida, Schreiben esa `Topshiriq | Mezon` ko‘rinishida. Muqobil javoblar ixtiyoriy; ilova ularni avtomatik tekshiradi, ammo har qanday erkin jumlaning grammatikasini AI orqali tekshirmaydi. Javoblar registri va yakuniy tinish belgisi yangi gap mashqlarida yumshoq tekshiriladi. Xato savollar darhol va tuzatilganidan keyin 1, 3, 7 kun oralig‘ida takrorlanadi; admin xato mavzularining jamlanmasini ko‘radi. Eski vazifalar o‘z tarkibida ishlaydi. Yangi shablon admin sahifasida mavjud; yangi fayl yuklash shart emas.

Schreiben: o‘quvchi yozma topshiriqni qoralama sifatida oflayn saqlashi, internetda yuborishi mumkin. Admin 4 mezon bo‘yicha 0–5 ball, tuzatilgan matn va izoh beradi. Tasdiqlash yoki qayta ishlashga yuborish mumkin; faqat tasdiqlangan Schreiben vazifa natijasiga qo‘shiladi. Yuborilgan yozma ish tahrirdan himoyalangan; qaytarilgan ish yangi urinish sifatida yuboriladi. O‘quvchi uchun baho, izoh va tuzatilgan matn ko‘rinadi. Yozma ish uchun yangi token mukofoti belgilangan emas. Xabarlar yozma ish yuborilganda va tekshirilganda ham yaratiladi.

Admin → Natijalar: bajarilish foizi, test natijasi, joriy bo‘lim/savol, berilgan/ayrilgan tokenlar, oxirgi sinxronlash va izoh. Ochiq hisobot har 30 soniyada yangilanadi. Oflayn faoliyat faqat qayta ulanishdan so‘ng ko‘rinadi. Yuborilgan kontent o‘zgarmaydi, yangi kontent uchun yangi vazifa yaratiladi.

## Bildirishnomalar
Ilova ichidagi bildirishnomalar: yangi vazifa, muddatdan bir kun oldin va muddat o‘tishi, admin uchun tugallanish xabari. Ro‘yxat yangilanadi va vazifalar soni navigatsiyada ko‘rinadi. PWA/brauzer foydalanuvchisi Vazifalar → Bildirishnomalar → Yoqish orqali tizim ruxsatini beradi. Push jo‘natish navbati ikki daqiqada tekshiriladi. Tizim xabarida shaxsiy mazmun ko‘rsatilmaydi. Native Android WebView PushManager-ni qo‘llamasa, ilova ichidagi bildirishnomalar ishlaydi; APK uchun mahalliy push integratsiyasi (masalan FCM) alohida talab qilinadi. Yangi qurilmada avtomatik ruxsat berilmaydi.

## Supabase
Avval `supabase_tasks_v298.sql` (mavjud `chat_is_admin()`), keyin `supabase_tasks_v299.sql` va `supabase_task_answer_normalize_v299.sql`, so‘ng `supabase_tasks_v300.sql`. Schreiben matni va baholari alohida RLS jadvalida; tasdiqlash serverga tegishli ustunda. RLS faqat egasiga yoki adminga ruxsat beradi. Tokenlar server RPC orqali, javob vazifadagi to‘g‘ri javob bilan solishtiriladi va ledger takroriy kreditlarni to‘sadi. Push uchun `supabase/functions/db-task-push/index.ts` Edge Function, Vault'da `db_task_vapid_public`, `db_task_vapid_private`, `db_task_dispatch_secret` va `supabase_task_push_cron_v299.sql`. Vault sirlarini GitHub yoki ilova ichiga yozmang.

## Sinov
`node --test tests/*.test.cjs tests/*.test.js`

`python tools/prepare_android_web.py --web /tmp/deutschbek-web --output /tmp/deutschbek-build`
