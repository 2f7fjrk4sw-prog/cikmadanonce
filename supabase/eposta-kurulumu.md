# E-posta kurulumu

Kayıt onayı ve "Şifremi unuttum" postalarının gidebilmesi için bir kez yapılır. Supabase'in kendi postacısı yalnızca proje ekibine, saatte en fazla 2 posta gönderir; bu yüzden ayrı bir Gmail hesabı bağlanır.

Uygulama şifresini yalnızca Supabase'e yazın. Bu dosyaya, koda ya da sohbete yazmayın.

## 1. Site için Gmail hesabı
1. Kişisel adresiniz görünmesin diye site için yeni bir Gmail hesabı açın. Postalar bu adresten gider.
2. O hesapta 2 adımlı doğrulamayı açın: https://myaccount.google.com/security
3. https://myaccount.google.com/apppasswords sayfasında bir uygulama şifresi oluşturun. 16 harflik şifre bir kez gösterilir.

## 2. Supabase: posta sunucusu
**Authentication → Emails → SMTP Settings** bölümünde "Enable custom SMTP" seçeneğini açın.

| Alan | Değer |
|---|---|
| Sender email | açtığınız Gmail adresi |
| Sender name | Çıkmadan Önce |
| Host | smtp.gmail.com |
| Port | 465 |
| Username | açtığınız Gmail adresi |
| Password | 16 harflik uygulama şifresi (boşluksuz) |

## 3. Supabase: site adresi
**Authentication → URL Configuration**
- Site URL: `https://cikmadanonce-teal.vercel.app`
- Redirect URLs: `https://cikmadanonce-teal.vercel.app/**`

## 4. Supabase: e-posta ayarları
**Authentication → Sign In / Providers → Email**
- **Confirm email:** açık. Kimse başkasının adresiyle hesap açamaz.
- **Secure email change:** kapalı. Açık kalırsa kullanıcı adıyla açılmış hesaplara e-posta eklenemez, çünkü onay eski uydurma adrese de gider.

Confirm email'i 2. ve 3. adımdan önce açmayın; yeni üyeler onay postası alamaz.

## 5. Türkçe posta metinleri
**Authentication → Emails → Templates**

**Confirm sign up**, konu: `Hesabınızı onaylayın`
```html
<h2>Çıkmadan Önce'ye hoş geldiniz</h2>
<p>Hesabınızı kullanmaya başlamak için adresinizi onaylayın:</p>
<p><a href="{{ .ConfirmationURL }}">Hesabımı onayla</a></p>
<p>Bu hesabı siz açmadıysanız bir şey yapmanız gerekmez.</p>
```

**Reset password**, konu: `Yeni şifrenizi belirleyin`
```html
<h2>Şifre yenileme</h2>
<p>Yeni şifrenizi yazmak için bağlantıyı açın:</p>
<p><a href="{{ .ConfirmationURL }}">Yeni şifre belirle</a></p>
<p>Bunu siz istemediyseniz bir şey yapmanız gerekmez, şifreniz değişmez.</p>
```

**Change email address**, konu: `E-posta adresinizi onaylayın`
```html
<h2>E-posta adresiniz</h2>
<p>Çıkmadan Önce hesabınıza bu adresi eklemek için bağlantıyı açın:</p>
<p><a href="{{ .ConfirmationURL }}">Adresimi onayla</a></p>
<p>Bunu siz istemediyseniz bir şey yapmanız gerekmez.</p>
```

## 6. Deneme
1. Sitede kullanıcı adınızla girin, **Hesap** bölümünden e-postanızı ekleyin ve gelen bağlantıyı açın.
2. Çıkış yapıp **Şifremi unuttum** ile yeni şifre belirleyin.
