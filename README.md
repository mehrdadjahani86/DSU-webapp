# Miras — آکادمی هوشمند میراث

یک وب‌اپلیکیشن آموزشی **موبایل‌محور** و هوش‌مصنوعی‌محور برای یادگیری دیجیتال مارکتینگ. با آنبوردینگ و آزمون تشخیصی تطبیقی، یک **پروفایل**، **نقشه راه شخصی**، **میکروکلاس‌ها** و **کوییزهای اختصاصی** برای هر کاربر می‌سازد.

ساخته‌شده با **Next.js (App Router) + TypeScript + Tailwind CSS v4 + Prisma + SQLite**، طراحی RTL با فونت **Vazirmatn** و استایل glassmorphism.

> **MVP لوکال — همه دوره‌ها رایگان.** زیرساخت billing آماده است ولی خاموش (`BILLING_ENABLED=false`).

---

## امکانات

- **آنبوردینگ** → انتخاب موضوع/سرتیفیکیت → آزمون تشخیصی تطبیقی
- **نقشه راه شخصی** با AI بر اساس سرفصل‌های سرتیفیکیت
- **قفل سرفصل**: هر سرفصل با آزمون پایان سرفصل (۱۰ سؤال، ≥۷۰٪) باز می‌شود
- **میکروکلاس**: محتوای block-based (heading, list, table, flow, callout, …) تولیدشده توسط AI
- **کوییز ۵ سؤالی** (۳ سؤال درس + ۲ مرور اشتباهات قبلی) با UI تک‌سؤالی اسلاید
- **کش اشتراکی درس**: یک درس برای همه کاربران یک‌بار تولید می‌شود
- **Rate limiting** روی endpointهای AI
- **گواهینامه** پایان دوره با دکمه اشتراک‌گذاری LinkedIn
- **پنل مدیریت**: مدیریت دوره‌ها، سرتیفیکیت‌ها، سرفصل‌ها، کاربران، پرامپت‌ها

---

## اجرای لوکال

**نیازمندی‌ها:** Node.js 18.18+ (پیشنهادی 20 یا 22) و npm.

```bash
# ۱. نصب وابستگی‌ها
npm install

# ۲. ساخت فایل متغیرهای محیطی
cp .env.example .env.local
# فایل .env.local را باز کن و مقادیر را پر کن

# ۳. ساخت دیتابیس SQLite
npx prisma db push

# ۴. اجرای سرور توسعه
npm run dev
```

مرورگر را روی [http://localhost:3000](http://localhost:3000) باز کن.

---

## اجرا با Docker

**نیازمندی:** Docker و Docker Compose.

```bash
# ۱. کپی متغیرهای محیطی
cp .env.example .env.local
# فایل .env.local را باز کن و GAPGPT_API_KEY و ADMIN_PASSWORD را پر کن

# ۲. ساخت و اجرا
docker compose up -d --build

# ۳. مشاهده لاگ‌ها
docker compose logs -f miras
```

مرورگر: [http://localhost:3000](http://localhost:3000)

دیتابیس SQLite داخل volume داکر (`miras_data`) نگه‌داری می‌شود و با restart از بین نمی‌رود.

```bash
# توقف
docker compose down

# توقف + حذف دیتابیس (احتیاط!)
docker compose down -v

# یا با npm scripts
npm run docker:build
npm run docker:up
npm run docker:logs
npm run docker:down
```

---

### متغیرهای محیطی (`.env.local`)

```env
# کلید از https://gapgpt.app/platform-v2/tokens
GAPGPT_API_KEY=sk-...

# Base URL (الزامی برای GapGPT)
GAPGPT_BASE_URL=https://api.gapgpt.app/v1

# مدل AI — قابل تغییر از پنل مدیریت
GAPGPT_MODEL=deepseek-v4-flash

# رمز پنل مدیریت
ADMIN_PASSWORD=change-me

# مسیر دیتابیس SQLite (پیش‌فرض: data/miras.db)
DATABASE_URL="file:./data/miras.db"

# آدرس عمومی اپ
NEXT_PUBLIC_APP_URL=http://localhost:3000

# billing — false در MVP
BILLING_ENABLED=false

# Rate limit: max درخواست AI در هر پنجره زمانی
# AI_RATE_LIMIT_MAX=30
# AI_RATE_LIMIT_WINDOW_MS=60000
```

---

## ساختار پروژه

```
src/
  app/
    page.tsx                     # خانه / داشبورد
    onboarding/                  # آنبوردینگ
    select-course/               # انتخاب موضوع + سرتیفیکیت
    diagnostic/                  # آزمون تشخیصی تطبیقی
    path/                        # نقشه راه + جزئیات سرفصل
    learn/[stageId]/[lessonId]/  # میکروکلاس + کوییز
    stage-exam/[stageId]/        # آزمون پایان سرفصل
    profile/                     # پروفایل + گواهینامه
    admin/                       # پنل مدیریت
    api/                         # API routes
  components/
  lib/
    ai.ts                        # OpenRouter client
    engine.ts                    # منطق اصلی + AI orchestration
    db.ts                        # shim -> DataStore
    store/
      index.ts                   # getStore/setStore factory
      sqlite-store.ts            # SqliteStore (Prisma + SQLite)
      types.ts                   # DataStore interface
      shared-cache.ts            # کلید کش اشتراکی درس
    access.ts                    # access control (billing gate)
    identity.ts                  # userId management
    rate-limit.ts                # AI rate limiting
    billing/                     # Subscription types + NoopProvider
    config.ts                    # feature flags
    types.ts                     # domain types
    defaults.ts                  # prompts + onboarding defaults
prisma/schema.prisma             # SQLite schema
data/miras.db                    # runtime DB (gitignore)
docs/ai-context/                 # مستندات برای AI
```

---

## دستورها

```bash
npm run dev          # سرور توسعه
npm run build        # بیلد production
npm run lint         # بررسی لینت
npx prisma db push   # اعمال schema به DB
npx prisma studio    # UI مستقیم روی دیتابیس
```

---

## پنل مدیریت

آدرس: `/admin` — بدون لینک در منوی اصلی.
رمز: مقدار `ADMIN_PASSWORD` در `.env.local`.

---

## مهاجرت از db.json به Postgres (آینده)

فقط کافی است:
1. در `prisma/schema.prisma` مقدار `provider` را از `sqlite` به `postgresql` تغییر دهید
2. `DATABASE_URL` را به PostgreSQL تنظیم کنید
3. `npx prisma migrate dev` را اجرا کنید

`engine.ts`، `db.ts` و همه routes دست‌نخورده باقی می‌مانند.
