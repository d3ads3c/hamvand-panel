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
};

export type ManagedTable = {
  name: string;
  label: string;
  description: string;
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

export const MANAGED_TABLES: ManagedTable[] = [
  {
    name: "campaigns",
    label: "کمپین‌ها",
    description: "کمپین‌ها، هدف مالی و بازه‌ی برگزاری",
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
      { name: "status", label: "وضعیت", type: "text", required: true },
      { name: "slug", label: "نشانی یکتا (slug)", type: "text", required: true },
      { name: "img", label: "نشانی تصویر", type: "text", required: true },
    ],
  },
  {
    name: "products",
    label: "محصولات",
    description: "محصولات و بسته‌های قابل عرضه",
    permission: "products",
    idType: "uuid",
    searchFields: ["name", "slug", "category", "summary", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "slug", label: "نشانی یکتا (slug)", type: "text", required: true },
      { name: "name", label: "نام محصول", type: "text", required: true },
      { name: "category", label: "دسته‌بندی", type: "text", required: true },
      { name: "product_type", label: "نوع محصول", type: "text", required: true },
      { name: "summary", label: "خلاصه", type: "text", required: true },
      { name: "description", label: "توضیحات", type: "text", required: true },
      { name: "features", label: "ویژگی‌ها (JSON)", type: "json", required: true },
      { name: "image_url", label: "نشانی تصویر", type: "text", required: true },
      { name: "image_alt", label: "متن جایگزین تصویر", type: "text", required: true },
      { name: "price_toman", label: "قیمت (تومان)", type: "number", required: true },
      { name: "status", label: "وضعیت", type: "text", required: true },
      { name: "options_schema", label: "ساختار گزینه‌ها (JSON)", type: "json", required: true },
      { name: "sort_order", label: "ترتیب نمایش", type: "number", required: true },
      { name: "created_at", label: "زمان ایجاد", type: "datetime", readOnly: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "customers",
    label: "اعضا و مشتریان",
    description: "حساب‌های اعضا و اطلاعات تماس",
    permission: "members",
    idType: "integer",
    searchFields: ["phone", "full_name", "email", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "phone", label: "شماره تلفن", type: "text", required: true },
      { name: "red_date", label: "تاریخ ثبت", type: "datetime", required: true },
      { name: "status", label: "وضعیت", type: "text", required: true },
      { name: "sub", label: "اشتراک", type: "text", required: true },
      { name: "full_name", label: "نام و نام خانوادگی", type: "text", nullable: true },
      { name: "email", label: "ایمیل", type: "text", nullable: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "contact_messages",
    label: "پیام‌های تماس",
    description: "پیام‌های دریافتی و وضعیت پیگیری",
    permission: "supporters",
    idType: "uuid",
    searchFields: ["name", "email", "subject", "body", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "name", label: "نام", type: "text", required: true },
      { name: "email", label: "ایمیل", type: "text", required: true },
      { name: "subject", label: "موضوع", type: "text", nullable: true },
      { name: "body", label: "متن پیام", type: "text", required: true },
      { name: "status", label: "وضعیت پیگیری", type: "text", required: true },
      { name: "created_at", label: "زمان دریافت", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "noncash_submissions",
    label: "درخواست‌های حمایت غیرنقدی",
    description: "پیشنهاد کالا یا مهارت برای حمایت",
    permission: "supporters",
    idType: "uuid",
    searchFields: ["kind", "category", "name", "phone", "location", "details", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "kind", label: "نوع حمایت (goods یا skill)", type: "text", required: true },
      { name: "category", label: "دسته‌بندی", type: "text", required: true },
      { name: "name", label: "نام", type: "text", required: true },
      { name: "phone", label: "شماره تلفن", type: "text", required: true },
      { name: "location", label: "موقعیت", type: "text", nullable: true },
      { name: "details", label: "جزئیات", type: "text", required: true },
      { name: "availability", label: "زمان در دسترس بودن", type: "text", nullable: true },
      { name: "status", label: "وضعیت پیگیری", type: "text", required: true },
      { name: "created_at", label: "زمان ثبت", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "articles",
    label: "مقاله‌ها",
    description: "محتوای تحریریه و وضعیت انتشار",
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
      { name: "status", label: "وضعیت انتشار", type: "text", required: true },
      { name: "published_at", label: "زمان انتشار", type: "datetime", nullable: true },
      { name: "created_at", label: "زمان ایجاد", type: "datetime", readOnly: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "programs",
    label: "برنامه‌ها",
    description: "برنامه‌های هم‌وند و زمان‌بندی انتشار",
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
      { name: "status", label: "وضعیت انتشار", type: "text", required: true },
      { name: "sort_order", label: "ترتیب نمایش", type: "number", required: true },
      { name: "published_at", label: "زمان انتشار", type: "datetime", nullable: true },
      { name: "created_at", label: "زمان ایجاد", type: "datetime", readOnly: true },
      { name: "updated_at", label: "آخرین ویرایش", type: "datetime", readOnly: true },
    ],
  },
  {
    name: "home_slides",
    label: "اسلایدهای صفحه اصلی",
    description: "بنرها، پیوندها و زمان نمایش صفحه اصلی",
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
    label: "آمار اثرگذاری",
    description: "شاخص‌ها و اعداد اثرگذاری نمایش‌داده‌شده در سایت",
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
    label: "گالری",
    description: "رسانه‌ها و پیوندهای گالری سایت",
    permission: "campaigns",
    idType: "integer",
    searchFields: ["title", "desc", "link", "status"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "desc", label: "توضیحات", type: "text", nullable: true },
      { name: "link", label: "پیوند رسانه", type: "text", required: true },
      { name: "status", label: "وضعیت", type: "text", required: true },
      { name: "views", label: "بازدید", type: "number", required: true },
    ],
  },
  {
    name: "poyesh",
    label: "پویش‌ها",
    description: "پویش‌های محتوایی و نشانی آن‌ها",
    permission: "campaigns",
    idType: "integer",
    searchFields: ["title", "desc", "status", "serial", "slug"],
    fields: [
      generatedId("id", "شناسه"),
      { name: "title", label: "عنوان", type: "text", required: true },
      { name: "desc", label: "توضیحات", type: "text", required: true },
      { name: "status", label: "وضعیت", type: "text", required: true },
      { name: "serial", label: "شناسه سریال", type: "text", required: true },
      { name: "slug", label: "نشانی یکتا (slug)", type: "text", required: true },
      { name: "img", label: "نشانی تصویر", type: "text", required: true },
    ],
  },
];

export const MANAGED_TABLE_BY_NAME = new Map(
  MANAGED_TABLES.map((table) => [table.name, table]),
);

export function getManagedField(table: ManagedTable, name: string) {
  return table.fields.find((field) => field.name === name);
}
