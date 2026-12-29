# بناء Android

مشروع Android الأصلي يتولد من إعدادات Capacitor داخل بيئة البناء. مجلد Android الناتج لا يُحفظ في Git؛ لتجنب رفع ملفات SDK أو نواتج البناء.

## بناء محلي
```bash
npm ci
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

`npx cap add android` يتنفذ مرة واحدة فقط في بيئة عمل نظيفة. بعد إنشاء مجلد `android/` استخدم `npx cap sync android` للتحديثات اللاحقة.

## GitHub Actions
Workflow: `.github/workflows/build-android.yml`
- يشتغل يدويًا أو عند Pull Request إلى `develop` أو تغييرات `develop` المحددة.
- يثبت Node 24 وAndroid SDK وJava 21.
- يبني الويب باستخدام `npm run build`.
- ينشئ مشروع Capacitor مؤقتًا ويزامن الأصول والإضافات.
- يحوّل أيقونة SVG إلى أيقونات Android وAdaptive Icon.
- يحوّل ملفات Splash portrait وlandscape إلى PNG ويتحقق من الأبعاد.
- يبني Debug APK ويرفع Artifact باسم `shawarma-debug-apk` لمدة 14 يومًا.

## حدود البناء
- Workflow يبني Debug APK فقط، وليس Release موقّعًا.
- يستخدم البناء `package-lock.json` مع `npm ci` لتثبيت شجرة الاعتماديات نفسها في كل تشغيل.
- لا تساوي نتيجة Gradle نجاح التثبيت أو التشغيل على جهاز فعلي.
- لا ترفع ملفات build أو SDK أو مفاتيح توقيع أو أسرار إلى المستودع.

## التحقق
اعتمد فقط نتيجة Android workflow المطابقة تمامًا لآخر SHA في الفرع. ثم ثبّت APK على جهاز Android واختبر اللمس والصوت والحفظ والعمل دون إنترنت والأداء.
