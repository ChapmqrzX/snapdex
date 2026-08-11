# SnapDex (Expo SDK 54)

## Bilgisayar kapalıyken kullanım

API zaten bulutta: `https://snapdex-api.onrender.com`  
Bu PC’de `npm run server` **açmana gerek yok**.

Telefonda PC’siz kullanmak için **Expo Go yetmez** (Expo Go, JS’i bu bilgisayardan alır). Android’e **APK** kur:

```bash
cd C:\dev\CatMeExpo
npx eas-cli build -p android --profile preview
```

Bitince Expo sayfasındaki APK linkini telefona indirip kur. İki telefona da aynı APK yeter.

## Geliştirme (PC açıkken)

```bash
cd C:\dev\CatMeExpo
npx expo start
```

QR ile Expo Go — sadece geliştirme içindir.

## Sunucu (Render)

Arkadaşlık / multiplayer Render’da. Kod güncellemesi için `server/` klasörünü Render’a deploy et.
Free planda ilk istek ~30 sn sürebilir (uyku); uygulama otomatik uyandırır.
