# Changelog — Miras MVP

## 2026-07-04 — MVP v4

### Added
- فیلدهای جدید داده: `quizCache`, `roadmapStatus`, `pendingNotifications`, `firstTryScore`, آیکون‌ها (data URL)
- کار پس‌زمینه (`src/lib/jobs.ts`) + نوتیفیکیشن in-app (`NotificationProvider`)
- APIهای `/api/notifications/ack`, `/api/roadmap/build`, `/api/quiz/pregen`, `/api/quiz/review`
- `AppShell` — عرض کامل پنل ادمین
- `CoursesTab` master-detail با CRUD و `IconUpload`
- `QuizHistoryDots` + باکس طلایی ۳ بار ۱۰۰٪
- `Modal` برای قفل سرفصل/میکروکلاس
- `useSound` — صداها از `public/sounds/`
- پیش‌ساخت کوییز هنگام ورود به میکروکلاس
- نقشه راه async بعد از آزمون تشخیصی

### Changed
- `QuizFlow` — امتیاز تلاش اول (`firstTryScore`)
- `submitQuiz` — سریع؛ به‌روزرسانی پروفایل در پس‌زمینه
- صفحه نتیجه کوییز — درصد واقعی + لحن تشویقی
- `/path` — آیکون سرفصل، وضعیت building، پاپ‌آپ قفل
- انتخاب سرتیفیکیت — گلوی نارنجی (`glow-honey`)

---

## 2026-07-04 — Docker

### Added
- `Dockerfile` — image production با Node 20 + Prisma + SQLite
- `docker-compose.yml` — اجرای لوکال با volume برای `data/`
- `docker-entrypoint.sh` — `prisma db push` خودکار قبل از start
- `.dockerignore` و `.env.example`
- npm scripts: `docker:build`, `docker:up`, `docker:down`, `docker:logs`

---

## 2026-07-02 — GapGPT AI Provider

### Changed
- سرویس AI از OpenRouter به **GapGPT** (`https://api.gapgpt.app/v1`) منتقل شد
- مدل پیش‌فرض: `deepseek-v4-flash`
- متغیرهای محیطی جدید: `GAPGPT_API_KEY`, `GAPGPT_BASE_URL`, `GAPGPT_MODEL`
- `callChatCompletion()` جایگزین `callOpenRouter()` در `src/lib/ai.ts`

---

## 2026-07-02 — معماری تجاری‌پذیر (Commercial-Ready Architecture)

### Added
- **DataStore interface** (`src/lib/store/types.ts`) — لایه abstraction برای دیتابیس
- **SqliteStore** (`src/lib/store/sqlite-store.ts`) — Prisma + SQLite پشت interface
- **store/index.ts** — factory با `getStore`/`setStore` (قابل تعویض برای test/production)
- **Shared lesson cache** (`SharedLessonCache` در Prisma) — یک درس برای همه کاربران یک‌بار AI می‌شود
- **Rate limiting** (`src/lib/rate-limit.ts`) — per-user محدودیت درخواست AI
- **Access control** (`src/lib/access.ts`) — server-side gate با `canAccess(user, resource)`
- **Identity layer** (`src/lib/identity.ts`) — مدیریت userId با migration از `dsu_user_id` به `miras_user_id`
- **Billing types** (`src/lib/billing/types.ts`) — `Subscription`, `Entitlements`, `PaymentProvider`
- **NoopPaymentProvider** — placeholder برای درگاه پرداخت آینده
- **Feature flags** (`src/lib/config.ts`) — `BILLING_ENABLED`, `appPublicUrl`, `databaseUrl`
- دکمه اشتراک‌گذاری LinkedIn در گواهینامه پروفایل

### Changed
- `src/lib/db.ts` — از JSON file به shim روی SqliteStore (API یکسان؛ engine.ts بدون تغییر)
- `src/lib/ai.ts` — `X-Title` و `HTTP-Referer` به‌روز با برند Miras
- `src/lib/client.ts` — استفاده از `identity.ts` برای مدیریت userId
- `src/lib/engine.ts` — `getOrGenerateLesson` از shared cache استفاده می‌کند
- `src/lib/types.ts` — `User` دارای فیلدهای `subscription` و `entitlements` شد
- `src/app/api/lesson/route.ts` — access control + rate limit
- `src/app/api/quiz/route.ts` — rate limit
- `src/app/api/stage-exam/route.ts` — access control + rate limit
- `src/app/profile/page.tsx` — گواهینامه با عنوان دوره واقعی + دکمه LinkedIn
- `README.md` — بازنویسی کامل با اطلاعات درست

### Migration
- `npx prisma db push` برای ساخت `data/miras.db` در اولین اجرا کافی است
- داده‌های `db.json` موجود به‌صورت خودکار migrate می‌شوند

---

## 2025-06-30 — MVP v2 Polish

### Changed
- انیمیشن اسلاید بین سؤالات کوییز/آزمون (`animate-slide-next`)
- آزمون پایان سرفصل: توضیح «چرا گزینه اشتباه بود» (جدا از کوییز درس)

---

## 2025-06-30 — MVP v2 Initial Implementation

### Added
- فولدر `docs/ai-context/` برای مستندسازی AI
- انتخاب موضوع و سرتیفیکیت بعد از آنبوردینگ (`/select-course`)
- کاتالوگ دوره‌ها: دیجیتال مارکتینگ با ۲ سرتیفیکیت (Google, HubSpot)
- قفل سرفصل + آزمون پایان سرفصل (۱۰ سؤال، ≥۷۰٪، ۲ بار/روز)
- کوییز میکروکلاس ۵ سؤالی با UI تک‌سؤالی و تکرار اشتباهات
- `AiLoading` با progress bar و نکات رندوم
- پیش‌ساخت خودکار اولین میکروکلاس بعد از roadmap
- پنل ادمین: مدیریت موضوعات/سرتیفیکیت/سرفصل
- rebrand به Miras / آکادمی هوشمند میراث

### Changed
- پرامپت roadmap: بدون محدودیت تعداد، بر اساس سرفصل سرتیفیکیت
- پرامپت quiz: ۵ سؤال (۳ درس + ۲ اشتباه قبلی)
- پرامپت جدید: `stageExam` برای آزمون پایان سرفصل
- مدل User/Progress: فیلدهای انتخاب دوره، قفل سرفصل، اشتباهات قبلی
