# Cloudflare Pages + Private GitHub Yayınlama Rehberi

Bu proje **Cloudflare Pages** ve **Pages Functions (`functions/`)** mimarisiyle çalışır. Şifre kontrolü, 3 hatalı denemede 15 dakika IP engelleme ve `HttpOnly; Secure; SameSite=Lax` oturum cookie'si tamamen sunucu (Edge) tarafında çalışır.

## 1. Cloudflare Pages Gizli Değişkenleri (Zorunlu)
Cloudflare Dashboard → **Workers & Pages → `gulsum-22-birthday` → Settings → Environment variables** bölümünden şu iki değişkeni **Encrypt (Secret)** olarak ekleyin:
- `SITE_PASSWORD` = `2004` *(veya bunun yerine `SITE_PASSWORD_HASH` olarak `2004` değerinin SHA-256 hex özeti)*
- `SESSION_SECRET` = en az 32 karakterli rastgele gizli anahtar

## 2. Cloudflare KV Bağlantısı (Önerilen – Kalıcı Rate Limiting)
1. **Workers & Pages → KV → Create a namespace** ile `AUTH_KV` adında bir KV oluşturun.
2. Projenin **Settings → Functions → KV namespace bindings** bölümünden Variable name: `AUTH_KV` olacak şekilde bağlayın.

## 3. GitHub Actions ile Otomatik Dağıtım
`.github/workflows/deploy.yml` dosyası `main` dalına yapılan her push işleminde Cloudflare Pages'e otomatik dağıtım yapar.
GitHub Private deponuzda **Settings → Secrets and variables → Actions** altına şu iki gizli anahtarı ekleyin:
- `CLOUDFLARE_API_TOKEN` (Cloudflare Pages:Edit yetkili API token)
- `CLOUDFLARE_ACCOUNT_ID` (Cloudflare hesap ID'niz)

Alternatif olarak Cloudflare Pages panelinden **Connect to Git** seçerek Private GitHub deponuzu doğrudan da bağlayabilirsiniz.
