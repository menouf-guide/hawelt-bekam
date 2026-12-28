# حوّلت بكام؟ — نسخة GitHub Pages

موقع ثابت كامل لدليل المصريين بالخارج: حاسبة تحويل بأسعار محدّثة تلقائيًا
(7 عملات)، بوابتا أدلة «هسافر من مصر» و«أنا بره مصر» (40 دليلًا، لكل دليل
صفحة خاصة به للسيو)، بحث داخل الأدلة، أزرار «روح للخدمة الرسمية»،
قسم «احجز تذكرتك» و«حوّل فلوسك»، «بيتك في مصر»، الشهادات الدولارية،
وتنبيهات أسعار، بوضع ليلي (افتراضي) ونهاري بألوان علم مصر.

الموقع يعمل **بدون أي خادم**: ملفات HTML/CSS/JS ثابتة فقط.

## هيكل المشروع

```
index.html            الصفحة الرئيسية (حاسبة + أسعار + بحث + بوابات)
transfers.html        التحويلات: حاسبة + أسعار + تطبيقات التحويل + سجل الأسعار
flights.html          احجز تذكرتك
leave.html            بوابة «هسافر من مصر»
abroad.html           بوابة «أنا بره مصر»
housing.html          بيتك في مصر + حاسبة مقدم وقسط
certificates.html     الشهادات الدولارية
account.html          حسابي وتنبيهات الأسعار والمظهر
guides/*.html         صفحة مستقلة لكل دليل (40 صفحة) بعنوان ووصف للسيو
css/style.css         التصميم (ليلي/نهاري، خطوط Changa وTajawal)
js/app.js             الحاسبة والأسعار الحية والبحث والتنبيهات والمظهر
js/guides-data.js     فهرس البحث في الأدلة
js/firebase-config.js إعداد Firebase (فارغ حاليًا — انظر الأسفل)
data/rates.json       آخر أسعار محفوظة (احتياطي لو تعذّر الجلب الحي)
data/history.json     سجل الأسعار اليومي (يتبني يومًا بيوم، بلا أيام مخترعة)
scripts/update-rates.mjs  سكربت تحديث الأسعار
.github/workflows/update-rates.yml  تشغيل السكربت كل ساعة تلقائيًا
sitemap.xml / robots.txt            للسيو (حدّث الدومين فيهما بعد الشراء)
CNAME.example         نموذج ملف الدومين (غير مفعّل — انظر الأسفل)
js/banner.js          صور بانر القاهرة (ليلي/نهاري) مضمّنة data URI — الموقع كله ملفات نصية
```

## كيف تتحدث الأسعار؟

1. عند فتح الموقع، المتصفح يجلب السعر الحي من
   `https://open.er-api.com/v6/latest/USD` ويحسب سعر كل عملة بالجنيه
   (`rates.EGP / rates[currency]`). السعر استرشادي عالمي وقد يختلف قليلًا
   عن سعر شراء البنك، والموقع يقول ذلك صراحة.
2. لو تعذّر الجلب الحي (انقطاع أو حظر)، يقرأ الموقع `data/rates.json`
   ويعرض تاريخ آخر تحديث.
3. GitHub Actions يشغّل `scripts/update-rates.mjs` **كل ساعة** فيحدّث
   `data/rates.json` ويضيف/يحدّث سجل اليوم في `data/history.json`،
   ولا يرفع (commit) إلا لو تغيّر شيء فعلًا.

تنبيهات الأسعار محفوظة حاليًا في متصفح الزائر (`localStorage`)، فهي تعمل
فورًا بلا حسابات، لكنها لا تتزامن بين الأجهزة ولا تُرسل إشعارات.

## النشر على GitHub Pages (خطوة بخطوة)

> الحساب: استخدم حساب جيت هاب الحالي نفسه (حساب منوف 360) لكن في
> **مستودع جديد منفصل تمامًا** — ترافيك كل موقع يُحسب لوحده، ولا حاجة
> لحساب ثانٍ (شروط جيت هاب تسمح بحساب مجاني واحد للشخص).

1. على جيت هاب: **New repository** باسم مثل `hawelt-bekam`، واجعله
   **Public** (GitHub Pages المجاني يحتاج مستودعًا عامًا)، بدون README
   إضافي.
2. ارفع ملفات هذا المجلد كلها إلى المستودع (بما فيها مجلد `.github`
   المخفي) — بالسحب والإفلات من واجهة جيت هاب، أو بـ git:
   ```bash
   git init
   git add .
   git commit -m "حوّلت بكام؟ — النسخة الأولى"
   git branch -M main
   git remote add origin https://github.com/USERNAME/hawelt-bekam.git
   git push -u origin main
   ```
3. من المستودع: **Settings ← Pages**، وفي **Build and deployment**
   اختر **Deploy from a branch**، الفرع `main` والمجلد `/ (root)`، ثم Save.
4. بعد دقيقة أو اثنتين سيعمل الموقع على
   `https://USERNAME.github.io/hawelt-bekam/`.
5. تأكد أن تبويب **Actions** مفعّل في المستودع (Settings ← Actions ←
   General ← Allow all actions) حتى يعمل تحديث الأسعار كل ساعة.
   ملحوظة: GitHub يوقف الجدولة في المستودعات الخاملة 60 يومًا؛ أي دفع
   جديد يعيد تشغيلها.

## ربط الدومين (بعد شرائه فقط)

الدومين المرشح `haweltbekam.com` **لم يُشترَ بعد**، لذلك ملف الدومين
موجود كنموذج `CNAME.example` غير مفعّل. بعد الشراء (مثلًا من Cloudflare
أو Porkbun بحوالي 11 دولارًا سنويًا):

1. أعد تسمية `CNAME.example` إلى `CNAME` (محتواه سطر واحد: الدومين).
   إن اخترت دومينًا مختلفًا، اكتبه هو بدل المرشح.
2. حدّث الدومين في `sitemap.xml` و`robots.txt` إن اختلف عن المرشح.
3. عند مسجّل الدومين أضف سجلات DNS:
   - أربعة سجلات `A` للجذر `@` إلى عناوين GitHub Pages:
     `185.199.108.153` و`185.199.109.153` و`185.199.110.153` و`185.199.111.153`
   - سجل `CNAME` لـ `www` إلى `USERNAME.github.io`
4. في **Settings ← Pages ← Custom domain** اكتب الدومين واحفظ، وانتظر
   التحقق، ثم فعّل **Enforce HTTPS**.

## ربط Firebase لاحقًا (بحساب جوجل جديد منفصل)

الهدف: مزامنة تنبيهات الأسعار بين الأجهزة لاحقًا، دون أن تمس قراءات
Firestore الخاصة بمنوف 360 إطلاقًا.

1. أنشئ **حساب جوجل جديدًا** خاصًا بـ«حوّلت بكام؟» بنفسك، وفعّل
   التحقق بخطوتين.
2. من [Firebase Console](https://console.firebase.google.com) بهذا
   الحساب: أنشئ مشروعًا جديدًا (الخطة المجانية Spark تكفي للبداية)،
   وأنشئ قاعدة **Firestore**، وسجّل تطبيق **Web**.
3. انسخ كائن الإعداد الذي يعرضه Firebase وضعه في
   `js/firebase-config.js` مكان `null` (الإعداد العام للويب فقط —
   لا تضع أي مفتاح خاص أو service account في الموقع أبدًا).
4. فعّل **Authentication** (مثلًا تسجيل الدخول بجوجل) واضبط قواعد
   Firestore بحيث لا يقرأ كل مستخدم إلا تنبيهاته:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /alerts/{alertId} {
         allow read, write: if request.auth != null
           && request.auth.uid == resource.data.uid;
         allow create: if request.auth != null
           && request.auth.uid == request.resource.data.uid;
       }
     }
   }
   ```
5. بعدها يُطوَّر `js/app.js` ليحفظ التنبيهات في Firestore عند تسجيل
   الدخول، مع بقاء `localStorage` للزوار. راقب استهلاك القراءات من
   لوحة Firebase حتى لا تتجاوز الحد المجاني.

## Google Search Console (للسيو)

1. ادخل [Search Console](https://search.google.com/search-console)
   بحساب جوجل الجديد نفسه.
2. أضف الموقع كـ **Domain property** بالدومين، وتحقق بسجل DNS TXT عند
   المسجّل (أو URL-prefix بملف تحقق إن لم يكن الدومين جاهزًا بعد).
3. من **Sitemaps** أرسل: `sitemap.xml`.
4. تابع **Pages** لترى صفحات الأدلة وهي تُفهرس، و**Performance** لترى
   أسئلة البحث التي يصل بها الناس — وهي نفس صيغة عناوين الأدلة.

## تشغيل محلي للتجربة

```bash
cd hawelt-bekam-github
python3 -m http.server 8000
# افتح http://localhost:8000
```

لاختبار سكربت الأسعار دون شبكة:
`HB_RATES_FIXTURE=fixture.json node scripts/update-rates.mjs`
حيث `fixture.json` نسخة محفوظة من رد واجهة الأسعار.
