# Miras (آکادمی هوشمند میراث) — Project Context

> **این فایل برای مدل‌های AI است.** با هر تغییر مهم در پروژه، این فولدر را به‌روز کنید.

## خلاصه

Miras یک وب‌اپ موبایل‌محور آموزشی با positioning «آکادمی هوشمند» است. با AI مسیر یادگیری هر کاربر را بر اساس آنبوردینگ، آزمون تشخیصی، و **سرتیفیکیت انتخاب‌شده** شخصی‌سازی می‌کند.

## MVP v2 — تغییرات کلیدی (نسبت به v1)

| قابلیت | توضیح |
|--------|--------|
| انتخاب موضوع + سرتیفیکیت | بعد از آنبوردینگ، کاربر موضوع و سرتیفیکیت (مثلاً Google DM) را انتخاب می‌کند |
| مسیر بر اساس سرفصل سرتیفیکیت | AI بدون محدودیت تعداد، میکروکلاس‌ها را از سرفصل‌های سرتیفیکیت می‌سازد |
| قفل سرفصل | فقط سرفصل اول باز است؛ آزمون پایان سرفصل (۱۰ سؤال، ≥۷۰٪) سرفصل بعد را باز می‌کند |
| کوییز میکروکلاس | ۵ سؤال (۳ از درس + ۲ از اشتباهات قبلی)، UI تک‌سؤالی با اسلاید |
| آزمون پایان سرفصل | ۱۰ سؤال، توضیح اشتباه بدون تکرار؛ حداکثر ۲ بار در روز |
| لودینگ AI | Progress bar متحرک + نکات رندوم هر ۸ ثانیه |
| پیش‌ساخت درس اول | بعد از ساخت roadmap، اولین میکروکلاس خودکار generate می‌شود |
| پنل ادمین | مدیریت موضوعات، سرتیفیکیت‌ها، سرفصل‌ها |
| برند | Miras / آکادمی هوشمند میراث |

## Core Loop

```
Onboarding → Select Topic/Certificate → Diagnostic → Profile + Roadmap
→ Learn → Micro-lesson Quiz → Stage Exam → Unlock Next Stage → Repeat
```

## Tech Stack

- **Next.js** (App Router) + **TypeScript** + **Tailwind CSS v4**
- **GapGPT** (OpenAI-compatible) برای AI — مدل پیش‌فرض `deepseek-v4-flash`
- **File DB** (`data/db.json`) — بدون DB خارجی
- RTL، فونت Vazirmatn، glassmorphism

## ساختار پوشه‌ها

```
src/
  app/                    # صفحات و API routes
  components/             # UI، QuizFlow، LessonRenderer، BottomNav
  lib/
    types.ts              # مدل داده
    courses.ts            # داده پیش‌فرض دوره‌ها
    engine.ts             # منطق AI (پروفایل، roadmap، درس، کوییز، آزمون)
    progress.ts           # قفل سرفصل، محدودیت آزمون روزانه
    loading-tips.ts       # نکات لودینگ
    db.ts, ai.ts, client.ts, defaults.ts
docs/ai-context/          # ← همین فولدر (برای AI)
data/db.json              # runtime (gitignore)
```

## API Routes مهم

| Route | کار |
|-------|-----|
| `POST /api/onboarding` | ساخت کاربر |
| `GET/POST /api/courses` | لیست/انتخاب دوره |
| `POST /api/diagnostic` | تولید آزمون تشخیصی |
| `POST /api/diagnostic/complete` | پروفایل + roadmap + پیش‌ساخت درس اول |
| `POST /api/lesson` | تولید میکروکلاس |
| `POST /api/quiz` | کوییز ۵ سؤالی |
| `POST /api/quiz/submit` | ثبت کوییز + به‌روزرسانی پروفایل |
| `POST /api/stage-exam` | آزمون پایان سرفصل |
| `POST /api/stage-exam/submit` | ثبت نتیجه آزمون |
| `/api/admin/*` | پنل مدیریت |

## متغیرهای محیطی

```env
GAPGPT_API_KEY=...
GAPGPT_BASE_URL=https://api.gapgpt.app/v1
GAPGPT_MODEL=deepseek-v4-flash
ADMIN_PASSWORD=change-me
DATABASE_URL=file:./data/miras.db
```

## نکات برای AI بعدی

1. قبل از تغییر APIهای Next.js، `node_modules/next/dist/docs/` را بخوانید (نسخه breaking دارد).
2. طراحی **ماژولار** نگه دارید — منطق در `lib/`، UI در `components/`.
3. هر تغییر معماری را در این فولدر document کنید.
4. commit فقط وقتی کاربر بخواهد.
