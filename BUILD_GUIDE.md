# Kurs Aidat Yönetimi - APK Build Rehberi

## Önkoşullar

1. **Expo Account**: [https://expo.dev](https://expo.dev) adresinden ücretsiz hesap açın
2. **EAS CLI**: Terminal'de `npm install -g @expo/eas-cli` komutu ile yükleyin (zaten yüklü)

## APK Build Adımları

### 1. EAS'a Giriş Yapın
```bash
eas login
```
Expo hesap bilgilerinizi girin.

### 2. Projeyi EAS'ta Konfigure Edin
```bash
eas init
```
Bu komut projenizi EAS'ta kaydeder ve `app.json` dosyasına project ID ekler.

### 3. APK Build Başlatın
```bash
npm run build:apk
```
veya
```bash
eas build --platform android --profile preview
```

### 4. Build Sürecini Takip Edin
- Build süreci 10-15 dakika sürebilir
- Build durumunu [https://expo.dev](https://expo.dev) adresindeki dashboard'tan takip edebilirsiniz
- Build tamamlandığında APK dosyasını indirebilirsiniz

## Alternatif Build Profilleri

### APK Build (Test için)
```bash
npm run build:apk
```

### AAB Build (Google Play Store için)
```bash
npm run build:aab
```

## Sorun Giderme

### Login Problemi
Eğer `eas login` komutu çalışmıyorsa:
1. Expo hesabınızın email/password'ünü kontrol edin
2. İki faktörlü kimlik doğrulama aktifse, app-specific password kullanın

### Build Hatası
1. `expo doctor` komutu ile projeyi kontrol edin
2. Dependency'leri güncelleyin: `npx expo update`

## Dosya Yapısı

Proje şu şekilde konfigure edilmiştir:
- `app.json`: Expo konfigürasyonu ve Android build ayarları
- `eas.json`: EAS build profilleri
- Package: `com.kursaidat.app`

## Build Sonrası

APK dosyası indirildikten sonra:
1. Android cihazınıza APK'yı yükleyebilirsiniz
2. "Bilinmeyen kaynaklar"dan uygulama yüklemeye izin vermeniz gerekebilir
3. Uygulama Wing Tsun ve Escrima kursları için öğrenci ve ödeme yönetimi sağlar
