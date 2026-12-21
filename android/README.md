# Deutschbek Android APK (sinov)
Android 8.0+; o‘rnatiladigan APK. Veb-saytning main branchiga tegilmaydi.
- Matnli A1–C1, Asaka, lug‘at, testlar, imtihon ma’lumotlari va mahalliy Arena APK ichiga yuklanadi.
- Audio APKga qo‘shilmaydi. Lug‘atdagi mavjud daraja/dars audio yuklash tugmasi Cache Storage orqali saqlaydi; tinglangan MP3 fayllar ham keshlanadi.
- Supabase hisob, sinxronlash, chat va onlayn Arena uchun internet kerak. Birinchi login ham internet talab qiladi. Mehmon rejimi internetsiz ochiladi.
- APK veb-sayt bilan bir xil HTTPS originidan foydalanadi; Android WebView xotirasi brauzerdan mustaqil. Faqat ommaviy paketlangan resurslar lokal beriladi, Supabase API javoblari keshlanmaydi.
- Yangi APK o‘rnatilganda ma’lumotlar saqlanishi uchun bir xil release signing kaliti kerak. CI debug APK faqat sinov uchun, Play Store relizi emas.
## Build
JDK 17, Android SDK 35, Gradle 8.10.2:
```sh
python3 android/prepare-assets.py
cd android
gradle :app:assembleDebug
```
Fayl: android/app/build/outputs/apk/debug/app-debug.apk. GitHub Actions artifact orqali ham olinadi.
## Qurilmada sinov
1. Internet o‘chiq holda yangi o‘rnatish: mehmon, kurs ochilishi, test va ilovani qayta ochish.
2. Internet bilan login, profil/sinxronizatsiya va Arena; A1 daraja audiosini yuklash.
3. Internetni o‘chirish: yuklangan audio, test, ilovani yopib ochish.
4. Internetni qayta yoqish: natijalar sinxronizatsiyasi.
5. Login tasdiqlash xati, profil rasmi tanlash va Android orqaga tugmasi.
