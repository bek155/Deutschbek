# Deutschbek Android (324 bazasi)

Android package: `uz.deutschbek.app`. Capacitor 7, Java 21, Android SDK 35.
Web va Android bitta manbadan foydalanadi; mavjud Supabase URL, login, kurslar va natijalar saqlanadi. APK ichiga audio va kurslar ham joylanadi. PWA avtomatik web yangilovchisi APK ichida o'chiriladi; APK yangi build bilan yangilanadi.

## Build
GitHub Actions → Deutschbek Android APK → Run workflow (capacitor-android-v324 branch). Artifact: Deutschbek-Android-debug. Debug APK test uchun; tarqatish uchun o'zgarmas release keystore va signed APK/AAB kerak.
Lokal: android-app ichida npm install, npm run prepareWeb, npx cap add android, node configure-native.cjs, npx cap sync android, cd android && ./gradlew assembleDebug.
Firebase'siz build ham mumkin, lekin faqat mahalliy eslatmalar ishlaydi.

## Firebase
1. https://console.firebase.google.com/ → Create project (Deutschbek). Analytics ixtiyoriy.
2. Project settings → Your apps → Android → package name `uz.deutschbek.app`.
3. Download google-services.json. GitHub repo Settings → Secrets and variables → Actions → New repository secret: FIREBASE_ANDROID_CONFIG, qiymati faylning to'liq JSON matni. Lokal build uchun android-app/google-services.json.
4. Project settings → Service accounts → Generate new private key. **Bu maxfiy server kaliti: GitHub, chat, APK yoki brauzerga qo'ymang.** Supabase Dashboard → bek155's Project → Edge Functions → Secrets → FCM_SERVICE_ACCOUNT_JSON qilib to'liq JSON matnini kiriting.
5. Cloud Messaging API (HTTP v1) enabled bo'lishi kerak.
6. Supabase SQL Editor: supabase_android_push.sql (faqat bir marta); Edge Function db-android-push ni deploy qiling. Function JWT tekshiruvini saqlang; alohida server admin tekshiruvi ham mavjud.
7. APK qayta build; Email bilan kiring → Bildirishnomalar → Yoqish. Android permission bering. Admin panel → Android bildirishnomasi → bitta sinov qurilmasi → Yuborish.

## Sinov
Telefon ekranini o'chirib push tekshiring; ilova foreground/background holati, ruxsat rad etilishi, logout va boshqa hisobga login, offline kundalik eslatma, A1/C1/audio, akkaunt natijalari va tokenlar. Android force-stop yoki energiya tejash bildirishnomani kechiktirishi mumkin. Server credentials va real Android test bo'lmaguncha FCM yetkazilishi tasdiqlanmagan.
Admin yuborish 500 faol qurilmaga qadar; shaxsiy yoki maxfiy matn yubormang. FCM registration tokenlari 90 kunlik yangilanish oynasi bilan yuboriladi. Mavjud PWA Web Push/Vazifalar avtomatik dispatch alohida qoladi; Android versiyasiga avtomatik Vazifa push routing keyingi bosqich.

## Automatic web updates
The APK updater checks the existing owner-controlled GitHub android-web-updates release on launch and every five minutes while active. Defaults to Wi-Fi; the notification screen allows mobile data too. Size, SHA-256, permitted HTTPS redirect hosts, ZIP traversal, HTML/version checks and unchanged notification API are verified. Compatible web content is applied at the next app launch, without killing a current lesson. Bundled audio remains available; new audio may need internet. If notification API changes, install a new APK. Native upgrades (Capacitor, manifest, Firebase config) require signed APK updates or Play Store; ordinary Android does not grant silent install. The existing older APK build does not contain this new updater.
