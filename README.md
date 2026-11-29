# Gülsüm – 22. Yaş Günü Dijital Deneyimi (Cloudflare Pages)

Gülsüm'ün 22. yaş günü için hazırlanmış; sunucu taraflı şifre korumalı, gerçek fotoğraflarından, anılarından ve hatıra filminden oluşan Cloudflare Pages + Pages Functions uygulaması.

## Güvenlik ve Mimari
- **Giriş Ekranı (`index.html` + `js/login.js`)**: Mobil öncelikli şifre girişi. Şifre HTML veya JavaScript içinde tutulmaz.
- **Edge Middleware (`functions/_middleware.js`)**: Geçerli `HttpOnly; Secure; SameSite=Lax` oturum cookie'si olmadan `/app.html`, `/assets/photos/*`, `/data/*` ve `/exports/*` dosyalarına doğrudan erişimi engeller.
- **Brute-Force Koruması (`functions/api/auth/login.js`)**: 3 hatalı denemeden sonra IP bazlı 15 dakika engelleme uygular (`AUTH_KV` veya bellek içi yedek).
- **12 Saatlik Oturum & Çıkış**: HMAC-SHA256 imzalı 12 saatlik oturum ve `/api/auth/logout` ile çıkış desteği.

Kurulum ve Cloudflare Secret ayarları için [Documentation/DEPLOYMENT.md](Documentation/DEPLOYMENT.md) dosyasına bakabilirsiniz.
