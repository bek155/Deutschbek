# Deutschbek v286 — parolni tiklash

## Server sozlamalari

Frontend Supabase Auth `POST /auth/v1/recover` orqali bir martalik recovery xati so‘raydi. Havola **https://bek155.github.io/Deutschbek/** manziliga qaytishi kerak.

Supabase Dashboard > Authentication > URL Configuration:
- **Site URL** yoki **Redirect URLs** ro‘yxatida `https://bek155.github.io/Deutschbek/` mavjud bo‘lsin. Boshqa mavjud manzillarni olib tashlamang.
- Authentication > Email Templates > Reset password shablonida standart `{{ .ConfirmationURL }}` havolasi saqlansin. (Ixtiyoriy: `type=recovery&token_hash={{ .TokenHash }}` callback ham qo‘llanadi.)
- Barcha foydalanuvchilarga xat yetkazish uchun loyiha ishonchli SMTP xizmatiga ulangan bo‘lishi zarur. Supabase standart email xizmatida yetkazish va tezlik cheklovlari mavjud.

Ilova eski parol, admin maxfiy kaliti yoki boshqa hisobning seansini ishlatmaydi. Recovery token URLdan olib tashlanadi, localStorage'ga yozilmaydi. Yangi parol kamida 8 belgi; ikki marta mos kiriting. Parol yangilangandan keyin foydalanuvchi qayta kiradi. O‘quv natijalari va hamyon o‘zgarmaydi.

## Tekshiruv

`node --test tests/password-recovery-v286.cjs`

Jonli sinov uchun maxsus test hisobiga recovery xati yuboring, xatdagi havolani bosing, yangi parolni tasdiqlang va yangi parol bilan qayta kiring. Haqiqiy foydalanuvchilarning parollarini sinov uchun o‘zgartirmang.
