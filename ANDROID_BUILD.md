# FANTORIA – Android APK Yaratish Yo‘riqnomasi

Ushbu loyiha **Android ARM64-v8a Release APK** (`FANTORIA.apk`) uchun to‘liq tayyorlangan. Mavjud 3D dunyo, qahramonlar, 14 kasb, jang, crafting, qurilish, topshiriqlar, kun/tun, ob-havo, musiqa va offline saqlash tizimlari to‘liq saqlangan.

## Package ma’lumotlari
- **App name**: `FANTORIA`
- **Package name**: `com.fantoria.worldofadventure`
- **Version**: `1.0.0` (versionCode: `1`)
- **Architecture**: `arm64-v8a`
- **Orientation**: `sensorLandscape` (to‘liq ekran)
- **Offline**: `INTERNET` ruxsati qo‘shilmagan — 100% internetsiz ishlaydi

## 1-usul: Kompyuterda Android Studio / Gradle bilan APK yaratish
Kerakli dasturlar:
- **JDK 17** (`JAVA_HOME` sozlangan bo‘lsin)
- **Android SDK** (API 35) va **Build-Tools 35**
- **Gradle 8.9+** (yoki Android Studio)

Qadamlar:
```bash
# 1. Web bundle ni yig‘ish va Android assets ichiga joylash
npm install
npm run android:sync

# 2. (Ixtiyoriy) Release imzo kalitini yaratish
keytool -genkey -v -keystore android/fantoria-release.jks \
  -alias fantoria -keyalg RSA -keysize 2048 -validity 10000
cp android/keystore.properties.example android/keystore.properties
# keystore.properties ichidagi parollarni to‘ldiring

# 3. Release APK yig‘ish
cd android
gradle assembleRelease
```

Natija fayl:
`android/app/build/outputs/apk/release/FANTORIA.apk`

> **Eslatma**: Agar `keystore.properties` yaratilmagan bo‘lsa, `assembleRelease` imzolanmagan APK yaratadi — uni Android Studio **Build → Generate Signed Bundle / APK** orqali imzolash mumkin.

## 2-usul: GitHub Actions (kompyutersiz avtomatik APK)
Loyihani GitHub ga yuboring — `.github/workflows/android-apk.yml` avtomatik JDK 17 va Android SDK bilan `FANTORIA.apk` ni yig‘ib, **Actions → Artifacts** bo‘limida yuklab olishga chiqaradi.

## Telefonga o‘rnatish
1. `FANTORIA.apk` ni Android (ARM64) telefoningizga ko‘chiring.
2. Faylni oching va kerak bo‘lsa **"Noma’lum manbalardan o‘rnatish"** ruxsatini bering.
3. O‘rnatilgach **FANTORIA** ni oching — barcha resurslar APK ichida, internet kerak emas.
