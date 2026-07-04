import type { CourseTopic } from "./types";

export const DEFAULT_COURSES: CourseTopic[] = [
  {
    id: "topic-digital-marketing",
    title: "دیجیتال مارکتینگ",
    description: "مسیر ورود به بازار کار دیجیتال — از مبانی تا تخصص",
    certificates: [
      {
        id: "cert-google-dm",
        topicId: "topic-digital-marketing",
        title: "Google Digital Marketing & E-commerce Certificate",
        description:
          "مسیر رسمی گوگل برای دیجیتال مارکتینگ و تجارت الکترونیک — مناسب ورود به بازار کار",
        chapters: [
          {
            id: "google-ch-1",
            order: 1,
            title: "مبانی دیجیتال مارکتینگ و تجارت الکترونیک",
            topics:
              "مفاهیم پایه دیجیتال مارکتینگ، نقش‌ها و وظایف در سازمان، سفر مشتری (Customer Journey)، قیف بازاریابی (Marketing Funnel)، مهارت‌های انتقال‌پذیر",
          },
          {
            id: "google-ch-2",
            order: 2,
            title: "جذب و تعامل با مشتریان از طریق دیجیتال مارکتینگ",
            topics:
              "استراتژی محتوا، بازاریابی شبکه‌های اجتماعی، بهینه‌سازی موتور جستجو (SEO)، تبلیغات جستجوی پولی (SEM)، کمپین‌های تبلیغاتی دیجیتال، ابزارهای کانوا، Hootsuite، Mailchimp",
          },
          {
            id: "google-ch-3",
            order: 3,
            title: "از لایک تا لید: تعامل آنلاین با مشتریان",
            topics:
              "استراتژی اجتماعی ارگانیک، مدیریت کامیونیتی، تبلیغات در شبکه‌های اجتماعی، بازاریابی اینفلوئنسر، تولید لید (Lead Generation)",
          },
          {
            id: "google-ch-4",
            order: 4,
            title: "بازاریابی ایمیلی (Email Marketing)",
            topics:
              "استراتژی ایمیل مارکتینگ، ساخت و مدیریت لیست مخاطبان، طراحی و نوشتن ایمیل‌های موثر، اتوماسیون ایمیل، اندازه‌گیری نتایج کمپین‌ها",
          },
          {
            id: "google-ch-5",
            order: 5,
            title: "آنالیتیکس و اندازه‌گیری بازاریابی",
            topics:
              "Google Analytics، شاخص‌های کلیدی (KPIs)، نرخ تبدیل (Conversion Rate)، نرخ کلیک (CTR) و ROI، تفسیر و گزارش‌گیری داده، بهینه‌سازی بر اساس داده",
          },
          {
            id: "google-ch-6",
            order: 6,
            title: "ساخت و مدیریت فروشگاه آنلاین",
            topics:
              "معرفی پلتفرم‌های تجارت الکترونیک، Shopify و ابزارهای مرتبط، تجربه کاربری (UX) در فروشگاه‌ها، مدیریت موجودی و سفارش، بهینه‌سازی صفحات محصول",
          },
          {
            id: "google-ch-7",
            order: 7,
            title: "ایجاد وفاداری مشتری آنلاین",
            topics:
              "استراتژی‌های نگهداری مشتری، برنامه‌های وفاداری، Customer Lifetime Value (CLV)، پشتیبانی دیجیتال، بازاریابی مجدد (Retargeting)",
          },
          {
            id: "google-ch-8",
            order: 8,
            title: "هوش مصنوعی در دیجیتال مارکتینگ (افزوده ۲۰۲۵)",
            topics:
              "Gemini برای تولید محتوا و تبلیغات، Performance Max با هوش مصنوعی، Smart Bidding و پیش‌بینی رفتار کاربر، تحقیق بازار با AI",
          },
        ],
      },
      {
        id: "cert-hubspot-dm",
        topicId: "topic-digital-marketing",
        title: "HubSpot Academy — Digital Marketing Certification",
        description:
          "چارچوب Inbound Marketing هاب‌اسپات — تمرکز بر محتوا، SEO و فروش هم‌راستا",
        chapters: [
          {
            id: "hubspot-ch-1",
            order: 1,
            title: "مبانی دیجیتال مارکتینگ",
            topics:
              "تعریف دیجیتال مارکتینگ، اینباند مارکتینگ (Inbound)، چرخه طیف (Flywheel)، کانال‌های دیجیتال مارکتینگ، تطابق فروش و بازاریابی",
          },
          {
            id: "hubspot-ch-2",
            order: 2,
            title: "چارچوب تولید محتوا",
            topics:
              "تعریف پرسونای مشتری (Buyer Persona)، فرآیند تولید محتوا، برنامه‌ریزی و تقویم محتوایی، ویرایش و بازبینی محتوا",
          },
          {
            id: "hubspot-ch-3",
            order: 3,
            title: "SEO و بهینه‌سازی وب‌سایت",
            topics:
              "نحوه رتبه‌بندی موتورهای جستجو، تحقیق کلمات کلیدی، SEO داخلی (On-Page)، لینک‌سازی (Link Building)، بهبود عملکرد وب‌سایت، اندازه‌گیری وضعیت SEO",
          },
          {
            id: "hubspot-ch-4",
            order: 4,
            title: "بازاریابی وبلاگ و محتوای متنی",
            topics:
              "ساختار پست وبلاگ، انتخاب موضوع و عنوان جذاب، تکنیک‌های نوشتن موثر، بهینه‌سازی محتوا برای جستجو",
          },
          {
            id: "hubspot-ch-5",
            order: 5,
            title: "بازاریابی ویدیو",
            topics:
              "استراتژی ویدیو مارکتینگ، ویدیو در مسیر Inbound، انواع ویدیو برای کسب‌وکار، توزیع و تبلیغ ویدیو",
          },
          {
            id: "hubspot-ch-6",
            order: 6,
            title: "استراتژی شبکه‌های اجتماعی",
            topics:
              "استراتژی اجتماعی اینباند، انتخاب پلتفرم‌های مناسب، تولید محتوای جذاب، ایجاد وفاداری مخاطب، اندازه‌گیری ROI اجتماعی",
          },
          {
            id: "hubspot-ch-7",
            order: 7,
            title: "تبلیغات جستجوی پولی (PPC)",
            topics:
              "نحوه کار تبلیغات پولی، هدف‌گیری رفتاری و متنی، نوشتن کپی تبلیغاتی موثر، بهترین شیوه‌های Google Ads، Retargeting (تبلیغات هدف‌گیری مجدد)",
          },
          {
            id: "hubspot-ch-8",
            order: 8,
            title: "ایمیل مارکتینگ با عملکرد بالا",
            topics:
              "عناصر ایمیل موثر، نرخ باز شدن (Open Rate)، بهینه‌سازی خط موضوع، تقسیم‌بندی مخاطبان، آزمون A/B در ایمیل",
          },
        ],
      },
    ],
  },
];

export function findCertificate(
  courses: CourseTopic[],
  certificateId: string,
): { topic: CourseTopic; certificate: CourseTopic["certificates"][0] } | null {
  for (const topic of courses) {
    const certificate = topic.certificates.find((c) => c.id === certificateId);
    if (certificate) return { topic, certificate };
  }
  return null;
}

export function formatCertificateSyllabus(
  certificate: CourseTopic["certificates"][0],
): string {
  return certificate.chapters
    .map(
      (ch) =>
        `سرفصل ${ch.order}: ${ch.title}\nموضوعات: ${ch.topics}`,
    )
    .join("\n\n");
}

export function getChapterIcon(
  courses: CourseTopic[],
  certificateId: string | undefined,
  chapterId: string | undefined,
): string | undefined {
  if (!certificateId || !chapterId) return undefined;
  const found = findCertificate(courses, certificateId);
  return found?.certificate.chapters.find((c) => c.id === chapterId)?.icon;
}
