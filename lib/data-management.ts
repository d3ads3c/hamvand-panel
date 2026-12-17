export type ManagedFieldType =
  | "text"
  | "number"
  | "boolean"
  | "datetime"
  | "json";

export type ManagedField = {
  name: string;
  label: string;
  type: ManagedFieldType;
  required?: boolean;
  nullable?: boolean;
  readOnly?: boolean;
  defaultValue?: string;
  reference?: "campaigns" | "poyesh";
  choices?: { value: string; label: string }[];
};

export type ManagedTable = {
  name: string;
  route: string;
  label: string;
  description: string;
  group: "content" | "supporters" | "finance" | "members";
  permission:
    | "campaigns"
    | "products"
    | "orders"
    | "supporters"
    | "payments"
    | "members";
  idType: "integer" | "uuid";
  searchFields: string[];
  fields: ManagedField[];
};

const generatedId = (name: string, label: string): ManagedField => ({
  name,
  label,
  type: "text",
  readOnly: true,
});

const publicationStatuses = [
  { value: "draft", label: "پیش‌نویس" },
  { value: "scheduled", label: "زمان‌بندی‌شده" },
  { value: "published", label: "منتشرشده" },
  { value: "archived", label: "بایگانی‌شده" },
];

const activityStatuses = [
  { value: "draft", label: "پیش‌نویس" },
  { value: "scheduled", label: "زمان‌بندی‌شده" },
  { value: "active", label: "فعال" },
  { value: "paused", label: "متوقف‌شده" },
  { value: "completed", label: "تکمیل‌شده" },
  { value: "archived", label: "بایگانی‌شده" },
];

const requestStatuses = [
  { value: "new", label: "جدید" },
  { value: "in_progress", label: "در حال پیگیری" },
  { value: "resolved", label: "رسیدگی‌شده" },
  { value: "spam", label: "هرزنامه" },
];

export const MANAGED_TABLES: ManagedTable[] = [
  {
    name: "campaigns",
    route: "campaigns",
    label: "کمپین‌ها",
    description: "کمپین‌ها، هدف مالی و بازه‌ی برگزاری",
    group: "content",
    permission: "campaigns",
    idType: "integer",
    searchFields: ["name", "desc", "slug", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "name", label: "نام کمپین", type: "text", required: true },
      { name: "desc", label: "توضیحات", type: "text", required: true },
      { name: "target", label: "مبلغ هدف (تومان)", type: "number", required: true },
      { name: "donated", label: "مبلغ جمع‌آوری‌شده (تومان)", type: "number", required: true },
      { name: "start_date", label: "شروع", type: "datetime", required: true },
      { name: "end_date", label: "پایان", type: "datetime", required: true },
      { name: "status", label: "وضعیت کمپین", type: "text", required: true, choices: activityStatuses },
      { name: "slug", label: "نشانی یکتا (slug)", type: "text", required: true },
      { name: "img", label: "نشانی تصویر", type: "text", required: true },
    ],
  },
  {
    name: "products",
    route: "products",
    label: "محصولات",
    description: "محصولات و بسته‌های قابل عرضه",
    group: "content",
    permission: "products",
    idType: "uuid",
    searchFields: ["name", "slug", "category", "summary", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "slug", label: "نشانی یکتا (slug)", type: "text", required: true },
      { name: "name", label: "نام محصول", type: "text", required: true },
      { name: "category", label: "دسته‌بندی", type: "text", required: true },
      {
        name: "product_type",
        label: "نوع محصول",
        type: "text",
        required: true,
        choices: [
          { value: "tree", label: "درخت" },
          { value: "banner", label: "بنر" },
        ],
      },
      { name: "summary", label: "خلاصه", type: "text", required: true },
      { name: "description", label: "توضیحات", type: "text", required: true },
      { name: "features", label: "ویژگی‌ها (JSON)", type: "json", required: true },
      { name: "image_url", label: "نشانی تصویر", type: "text", required: true },
      { name: "image_alt", label: "متن جایگزین تصویر", type: "text", required: true },
      { name: "price_toman", label: "قیمت (تومان)", type: "number", required: true },
      { name: "status", label: "وضعیت انتشار", type: "text", required: true, defaultValue: "draft", choices: publicationStatuses },
      { name: "options_schema", label: "ساختار گزینه‌ها (JSON)", type: "json", required: true },
      { name: "sort_order", label: "ترتیب نمایش", type: "number", required: true },
      { name: "created_at", label: "زمان ایجاد", type: "datetime", readOnly: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "customers",
    route: "customers",
    label: "اعضا و مشتریان",
    description: "حساب‌های اعضا و اطلاعات تماس",
    group: "members",
    permission: "members",
    idType: "integer",
    searchFields: ["phone", "full_name", "email", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "phone", label: "شماره تلفن", type: "text", required: true },
      { name: "red_date", label: "تاریخ ثبت", type: "datetime", required: true },
      {
        name: "status",
        label: "وضعیت حساب",
        type: "text",
        required: true,
        choices: [
          { value: "active", label: "فعال" },
          { value: "blocked", label: "مسدود" },
        ],
      },
      { name: "sub", label: "اشتراک", type: "text", required: true },
      { name: "full_name", label: "نام و نام خانوادگی", type: "text", nullable: true },
      { name: "email", label: "ایمیل", type: "text", nullable: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "contact_messages",
    route: "contact-messages",
    label: "پیام‌های تماس",
    description: "پیام‌های دریافتی و وضعیت پیگیری",
    group: "supporters",
    permission: "supporters",
    idType: "uuid",
    searchFields: ["name", "email", "subject", "body", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "name", label: "نام", type: "text", required: true },
      { name: "email", label: "ایمیل", type: "text", required: true },
      { name: "subject", label: "موضوع", type: "text", nullable: true },
      { name: "body", label: "متن پیام", type: "text", required: true },
      { name: "status", label: "وضعیت پیگیری", type: "text", required: true, defaultValue: "new", choices: requestStatuses },
      { name: "created_at", label: "زمان دریافت", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "noncash_submissions",
    route: "noncash-submissions",
    label: "درخواست‌های حمایت غیرنقدی",
    description: "پیشنهاد کالا یا مهارت برای حمایت",
    group: "supporters",
    permission: "supporters",
    idType: "uuid",
    searchFields: ["kind", "category", "name", "phone", "location", "details", "status"],
    fields: [
      generatedId("id", "شناسه"),
      {
        name: "kind",
        label: "نوع حمایت",
        type: "text",
        required: true,
        choices: [
          { value: "goods", label: "کالا" },
          { value: "skill", label: "مهارت" },
        ],
      },
      { name: "category", label: "دسته‌بندی", type: "text", required: true },
      { name: "name", label: "نام", type: "text", required: true },
      { name: "phone", label: "شماره تلفن", type: "text", required: true },
      { name: "location", label: "موقعیت", type: "text", nullable: true },
      { name: "details", label: "جزئیات", type: "text", required: true },
      { name: "availability", label: "زمان در دسترس بودن", type: "text", nullable: true },
      { name: "status", label: "وضعیت پیگیری", type: "text", required: true, defaultValue: "new", choices: requestStatuses },
      { name: "created_at", label: "زمان ثبت", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "articles",
    route: "articles",
    label: "مقاله‌ها",
    description: "محتوای تحریریه و وضعیت انتشار",
    group: "content",
    permission: "campaigns",
    idType: "uuid",
    searchFields: ["slug", "title", "category", "excerpt", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "slug", label: "نشانی یکتا (slug)", type: "text", required: true },
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "category", label: "دسته‌بندی", type: "text", required: true },
      { name: "excerpt", label: "خلاصه", type: "text", required: true },
      { name: "body", label: "متن مقاله (JSON)", type: "json", required: true },
      { name: "image_url", label: "نشانی تصویر", type: "text", required: true },
      { name: "image_alt", label: "متن جایگزین تصویر", type: "text", required: true },
      { name: "status", label: "وضعیت انتشار", type: "text", required: true, defaultValue: "draft", choices: publicationStatuses },
      { name: "published_at", label: "زمان انتشار", type: "datetime", nullable: true },
      { name: "created_at", label: "زمان ایجاد", type: "datetime", readOnly: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "programs",
    route: "programs",
    label: "برنامه‌ها",
    description: "برنامه‌های هم‌وند و زمان‌بندی انتشار",
    group: "content",
    permission: "campaigns",
    idType: "uuid",
    searchFields: ["slug", "title", "category", "summary", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "slug", label: "نشانی یکتا (slug)", type: "text", required: true },
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "category", label: "دسته‌بندی", type: "text", required: true },
      { name: "summary", label: "خلاصه", type: "text", required: true },
      { name: "description", label: "توضیحات", type: "text", required: true },
      { name: "image_url", label: "نشانی تصویر", type: "text", required: true },
      { name: "image_alt", label: "متن جایگزین تصویر", type: "text", required: true },
      { name: "status", label: "وضعیت انتشار", type: "text", required: true, defaultValue: "draft", choices: publicationStatuses },
      { name: "sort_order", label: "ترتیب نمایش", type: "number", required: true },
      { name: "published_at", label: "زمان انتشار", type: "datetime", nullable: true },
      { name: "created_at", label: "زمان ایجاد", type: "datetime", readOnly: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "home_slides",
    route: "home-slides",
    label: "اسلایدهای صفحه اصلی",
    description: "بنرها، پیوندها و زمان نمایش صفحه اصلی",
    group: "content",
    permission: "campaigns",
    idType: "uuid",
    searchFields: ["title", "category", "description", "link_url"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "category", label: "دسته‌بندی", type: "text", required: true },
      { name: "description", label: "توضیحات", type: "text", required: true },
      { name: "image_url", label: "نشانی تصویر", type: "text", required: true },
      { name: "image_alt", label: "متن جایگزین تصویر", type: "text", required: true },
      { name: "link_url", label: "نشانی پیوند", type: "text", required: true },
      { name: "action_label", label: "متن دکمه", type: "text", required: true },
      { name: "sort_order", label: "ترتیب نمایش", type: "number", required: true },
      { name: "is_active", label: "فعال", type: "boolean", required: true },
      { name: "starts_at", label: "شروع نمایش", type: "datetime", nullable: true },
      { name: "ends_at", label: "پایان نمایش", type: "datetime", nullable: true },
      { name: "created_at", label: "زمان ایجاد", type: "datetime", readOnly: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "impact_stats",
    route: "impact-stats",
    label: "آمار اثرگذاری",
    description: "شاخص‌ها و اعداد اثرگذاری نمایش‌داده‌شده در سایت",
    group: "content",
    permission: "campaigns",
    idType: "uuid",
    searchFields: ["label", "suffix", "source_note"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "label", label: "عنوان شاخص", type: "text", required: true },
      { name: "value", label: "مقدار", type: "number", required: true },
      { name: "suffix", label: "پسوند", type: "text", nullable: true },
      { name: "sort_order", label: "ترتیب نمایش", type: "number", required: true },
      { name: "is_active", label: "فعال", type: "boolean", required: true },
      { name: "source_note", label: "یادداشت منبع", type: "text", nullable: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "gallary",
    route: "gallery",
    label: "گالری",
    description: "رسانه‌ها و پیوندهای گالری سایت",
    group: "content",
    permission: "campaigns",
    idType: "integer",
    searchFields: ["title", "desc", "link", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "desc", label: "توضیحات", type: "text", nullable: true },
      { name: "link", label: "پیوند رسانه", type: "text", required: true },
      {
        name: "status",
        label: "وضعیت رسانه",
        type: "text",
        required: true,
        choices: [
          { value: "active", label: "فعال" },
          { value: "inactive", label: "غیرفعال" },
        ],
      },
      { name: "views", label: "بازدید", type: "number", required: true },
    ],
  },
  {
    name: "poyesh",
    route: "poyesh",
    label: "پویش‌ها",
    description: "پویش‌های محتوایی و نشانی آن‌ها",
    group: "content",
    permission: "campaigns",
    idType: "integer",
    searchFields: ["title", "desc", "status", "serial", "slug"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "desc", label: "توضیحات", type: "text", required: true },
      { name: "status", label: "وضعیت پویش", type: "text", required: true, choices: activityStatuses },
      { name: "serial", label: "شناسه سریال", type: "text", required: true },
      { name: "slug", label: "نشانی یکتا (slug)", type: "text", required: true },
      { name: "img", label: "نشانی تصویر", type: "text", required: true },
    ],
  },
  {
    name: "transactions",
    route: "transactions",
    label: "تراکنش‌ها",
    description: "پرداخت‌های ثبت‌شده برای کمپین‌ها و پویش‌ها",
    group: "finance",
    permission: "payments",
    idType: "uuid",
    searchFields: ["donor_name", "tracking_code", "payment_method", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "campaign_id", label: "کمپین مرتبط", type: "number", nullable: true, reference: "campaigns" },
      { name: "poyesh_id", label: "پویش مرتبط", type: "number", nullable: true, reference: "poyesh" },
      { name: "amount", label: "مبلغ (تومان)", type: "number", required: true },
      { name: "donor_name", label: "نام پرداخت‌کننده", type: "text", nullable: true },
      { name: "donor_phone", label: "شماره تماس", type: "text", nullable: true },
      { name: "payment_method", label: "روش پرداخت", type: "text", nullable: true },
      { name: "tracking_code", label: "کد پیگیری", type: "text", nullable: true },
      {
        name: "status",
        label: "وضعیت",
        type: "text",
        required: true,
        defaultValue: "pending",
        choices: [
          { value: "pending", label: "در انتظار" },
          { value: "paid", label: "پرداخت‌شده" },
          { value: "failed", label: "ناموفق" },
          { value: "refunded", label: "بازپرداخت‌شده" },
        ],
      },
      { name: "created_at", label: "زمان ثبت", type: "datetime", readOnly: true },
      { name: "paid_at", label: "زمان پرداخت", type: "datetime", nullable: true },
    ],
  },
  {
    name: "reviews",
    route: "reviews",
    label: "دیدگاه‌ها",
    description: "بازخوردهای ثبت‌شده برای کمپین‌ها و پویش‌ها",
    group: "supporters",
    permission: "campaigns",
    idType: "uuid",
    searchFields: ["reviewer_name", "body", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "campaign_id", label: "کمپین مرتبط", type: "number", nullable: true, reference: "campaigns" },
      { name: "poyesh_id", label: "پویش مرتبط", type: "number", nullable: true, reference: "poyesh" },
      { name: "reviewer_name", label: "نام نویسنده", type: "text", required: true },
      { name: "rating", label: "امتیاز (۱ تا ۵)", type: "number", required: true },
      { name: "body", label: "متن دیدگاه", type: "text", required: true },
      {
        name: "status",
        label: "وضعیت انتشار",
        type: "text",
        required: true,
        defaultValue: "pending",
        choices: [
          { value: "pending", label: "در انتظار بررسی" },
          { value: "approved", label: "تأییدشده" },
          { value: "rejected", label: "ردشده" },
        ],
      },
      { name: "created_at", label: "زمان ثبت", type: "datetime", readOnly: true },
    ],
  },
];

export const MANAGED_TABLE_BY_NAME = new Map(
  MANAGED_TABLES.map((table) => [table.name, table]),
);
export const MANAGED_TABLE_BY_ROUTE = new Map(
  MANAGED_TABLES.map((table) => [table.route, table]),
);

export function getManagedField(table: ManagedTable, name: string) {
  return table.fields.find((field) => field.name === name);
}
