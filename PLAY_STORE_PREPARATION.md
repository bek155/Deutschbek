# Deutschbek — Google Play nashriga tayyorgarlik (2026-12-23)

**Holat: beta nomzod, ishlab chiqarish uchun hali tayyor emas.** Ushbu tarmoq main/PWA kodini o'zgartirmaydi. Manba: v288, commit 6048e5e. Capacitor 8.7.2, Android API 36, JDK 21, minSdk 24. Android ID `uz.deutschbek.app` (birinchi yuklashdan oldin egasi tasdiqlashi kerak); versionName 1.0.0, versionCode 1 (keyingi har bir Play AAB uchun oshiriladi).

## Amalga oshirilgan ishlar

- Bir xil manba va dizayn: `tools/prepare_play_web.py` faqat Android uchun `www/` yaratadi; A1–C1, Asaka, imtihonlar va Arena kodlari saqlangan.
- 7 493 MP3, dars JSON/JS va piktogrammalar lokal paketda; takroriy audio arxivlari olib tashlangan. Web assetlari ~192 MB (raw). Play Console ko'rsatadigan compressed download hajmini alohida tekshiring; kerak bo'lsa Play Asset Delivery yoki ixtiyoriy audio yuklab olishni joriy qiling.
- Capacitor native TTS ko'prigi, mikrofon (Sprechen uchun), tarmoq ruxsati, HTTPS; kamera/kontakt/joylashuv ruxsati qo'shilmagan. Backup o'chirilgan. Word parser endi mahalliy versiyadan ishlaydi; ba'zi rich-text chiqishlari DOMPurify bilan sanitizatsiya qilinadi.
- Play variantida web-kod o'zini GitHub orqali o'rnatmaydi; yangilash Play Store'ga yo'naltiriladi. Dars va onlayn ma'lumotlarni sinxronlash saqlangan. PWA va eski APK update workflow o'zgarishsiz.
- Real pul xaridiga yo'naltiruvchi tugmalar Play variantida vaqtincha olib tashlangan. O'rganish orqali to'plangan tokenlarni olmos/muzga almashtirish, oldingi balans va obuna saqlanadi. Real pulli xaridlar uchun Play Billing va serverda purchase token verifikatsiyasi kerak.
- Maxfiylik va hisobni o'chirish so'rovi uchun sahifalar. Tashqi so‘rov sahifasi aloqa manzili tasdiqlanmaguncha qoralama. Ilova ichida admin chatiga o‘chirish so‘rovi yozish yo‘li bor. Egasi emailni, ma'lumot saqlash/o'chirish amaliyotini va Data Safety deklaratsiyasini tekshirishi lozim. Email orqali so'rov haqiqiy o'chirishning o'zi emas.
- GitHub Actions: test, unsigned AAB; ixtiyoriy imzolash sirlar orqali. AAB avtomatik Play'ga yuklanmaydi.

## Lokal yig'ish

Node.js 22+, Android Studio Otter (2025.2.1) yoki yangiroq, JDK 21, SDK 36 va Build Tools 36.0.0.

```bash
npm ci
npm test
npm run android:sync
python3 tests/play-package-check.py
cd android
./gradlew bundleRelease
```

Windows: oxirgi buyruq `gradlew.bat bundleRelease` (PowerShell: `.\gradlew.bat bundleRelease`).
Android Studio'da `android/` papkasini ochib Sync, Build > Generate Signed App Bundle / APK > Android App Bundle ni tanlang. Upload keystore egasiga tegishli bo'lsin; parol va kalitni GitHubga qo'ymang. AAB: `android/app/build/outputs/bundle/release/app-release.aab`. Imzosiz AAB yuklashga yaroqli emas. Keystore env orqali ham sozlanishi mumkin: ANDROID_KEYSTORE_PATH (absolyut yo'l), ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD. Windows yoki Actions uchun signing yo'li alohida tekshiriladi.

## GitHub Actions

Pull request CI unsigned AAB yig'adi. Workflow main'ga qo'shilgach Actions → Android Play AAB → Run workflow. signed=true uchun repository secrets: ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD. GitHub CLI yoki repository secrets sahifasi orqali faqat o'zingizning upload key'ingizni kiriting. Bundle imzolanadi, lekin tarqatilmaydi.

## Sinov reja / nashr bloklovchilari

1. Native AAB build, API 24/36 qurilmalar, gesture/3-button nav, status bar/keyboard, portret/landscape, back action, mikrofon ruxsat berish/rad etish, nemischa TTS, katta audio, offline start va kesh, foto/Word tanlash.
2. Maxsus test hisoblar bilan login/signup, parol reset (hozir veb havolaga qaytadi), ikki qurilma sync, 72 soat wallet, Arena ikki ishtirokchi, xabarlar, admin huquqlari, RLS authorization — production foydalanuvchini o'zgartirmang.
3. Supabase security advisor topilmalarini egasi ko'rib chiqishi kerak. RLS yoqilgan, lekin bu barcha ruxsatlar xavfsiz degani emas; RPC vakolatlari, profil ko'rinishi, order va client progress statistikasi server tomonidan tekshirilishi kerak. Session tokenlarini xavfsiz storage'ga ko'chirish, to'liq remote rich-text sanitizatsiyasi; leaked-password himoyasini ko'rib chiqish.
4. Hisob o'chirish: support emailni tasdiqlash, egalikni tekshirish, Arena tarixini va boshqa bog'liq yozuvlarni ham tozalash, retention muddatlarini hujjatlashtirish, lokal logout/cache cleanup va qayta kirishni test qilish. Web maxfiylik/delete sahifalarini main Pages'ga chiqarish va ochiqligini tekshirish.
5. Chat va reytingdagi foydalanuvchi kontenti: qoidalar, report/block, administrator moderatsiyasi; nashrga qadar kerakli ishlarni amalga oshirish. Admin chat xaridning muqobil yo'li bo'lmasin.
6. Play Billing digital tovarlar, tarixiy entitlement saqlanishi; Play Console mahsulot ID, backend receipt verification, acknowledgements/refunds va sinov xaridlari. Pulli xarid bloklangan beta variantni ommaviy release qilishdan oldin qaror qabul qiling.
7. 16 KB page size tekshiruvi, AAB hajmi, dependency audit, Play pre-launch report; maxfiylik, Data safety, App access (test hisob), content rating, ads declaration, target audience, kontent va audio litsenziya auditi.
8. Yangi shaxsiy Play Console hisobiga tegishli bo'lsa, 12 tester 14 kun uzluksiz closed test, keyin production access so'rovi.
9. Store listing: 512×512 ikonka (mavjud), 1024×500 feature graphic, haqiqiy telefon skrinshotlari, tavsif, support email. Ilova ID va nashr raqamini tasdiqlash.

## Manbalar

- https://support.google.com/googleplay/android-developer/answer/11926878
- https://capacitorjs.com/docs/v8/android/setting-target-sdk
- https://support.google.com/googleplay/android-developer/answer/10144311
- https://support.google.com/googleplay/android-developer/answer/13327111
- https://support.google.com/googleplay/android-developer/answer/9858738
- https://support.google.com/googleplay/android-developer/answer/9876937
- https://support.google.com/googleplay/android-developer/answer/16559646
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://developer.android.com/guide/practices/page-sizes
- https://support.google.com/googleplay/android-developer/answer/9842756
