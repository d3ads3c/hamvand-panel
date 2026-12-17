"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilePicker } from "@/components/file-picker";
import { JalaliDatePicker } from "@/components/jalali-date-picker";
import { Icon } from "@/components/icon";
import type { ManagedField, ManagedTable } from "@/lib/data-management";
import type { ManagedRelationOptions } from "@/lib/managed-records";

type DataRow = Record<string, unknown>;

const controlClass =
  "min-h-11 w-full rounded-xl border border-[#e3eae5] bg-[#fbfcfb] px-3 text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:bg-white focus:ring-2 focus:ring-[#eaf2ec]";
const fileFields = new Set(["image_url", "img", "link"]);
const mediaFields = new Set([...fileFields, "image_alt"]);
const publishingFields = new Set([
  "status",
  "published_at",
  "starts_at",
  "ends_at",
  "start_date",
  "end_date",
  "paid_at",
  "sort_order",
  "is_active",
]);
const structuredFields = new Set(["features", "options_schema"]);
const largeTextFields = new Set([
  "desc", "description", "body", "details", "summary", "excerpt", "features",
  "options_schema", "source_note",
]);
const sectionDefinitions = [
  {
    title: "اطلاعات پایه",
    description: "مشخصات اصلی این رکورد را وارد کنید.",
    includes: (field: ManagedField) =>
      !largeTextFields.has(field.name) &&
      !mediaFields.has(field.name) &&
      !publishingFields.has(field.name) &&
      !structuredFields.has(field.name),
  },
  {
    title: "شرح و محتوا",
    description: "اطلاعات تکمیلی و متن‌های نمایشی.",
    includes: (field: ManagedField) =>
      largeTextFields.has(field.name) && !structuredFields.has(field.name),
  },
  {
    title: "رسانه و تصویر",
    description: "تصویر، متن جایگزین و پیوند رسانه.",
    includes: (field: ManagedField) => mediaFields.has(field.name),
  },
  {
    title: "وضعیت و زمان‌بندی",
    description: "وضعیت نمایش و زمان انتشار یا اجرا.",
    includes: (field: ManagedField) => publishingFields.has(field.name),
  },
  {
    title: "تنظیمات پیشرفته",
    description: "ساختارهای داده‌ای مورد استفاده این بخش.",
    includes: (field: ManagedField) => structuredFields.has(field.name),
  },
];

function SelectControl({
  id,
  value,
  options,
  placeholder,
  onChange,
  required,
}: {
  id: string;
  value: string;
  options: { value: string; label: string }[];
  placeholder: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const hasLegacyValue =
    value !== "" && !options.some((option) => option.value === value);
  return (
    <div className="relative">
      <select
        className={`${controlClass} appearance-none pl-10`}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        value={value}
      >
        <option value="">{placeholder}</option>
        {hasLegacyValue && (
          <option value={value}>مقدار فعلی: {value}</option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rotate-90 text-[#87928b]">
        <Icon name="chevron" size={15} />
      </span>
    </div>
  );
}

function initialValues(table: ManagedTable, row?: DataRow) {
  return Object.fromEntries(
    table.fields
      .filter((field) => !field.readOnly && field.name !== "id")
      .map((field) => {
        const value = row?.[field.name];
        if (value === undefined || value === null) {
          if (field.defaultValue !== undefined) return [field.name, field.defaultValue];
          if (field.type === "boolean") return [field.name, field.name === "is_active"];
          if (field.type === "json") {
            return [field.name, field.name === "options_schema" ? "{}" : "[]"];
          }
          return [field.name, ""];
        }
        if (field.type === "json") return [field.name, JSON.stringify(value, null, 2)];
        return [field.name, value];
      }),
  );
}

function FieldInput({
  field,
  value,
  onChange,
  inputId,
  relationOptions,
}: {
  field: ManagedField;
  value: unknown;
  onChange: (value: unknown) => void;
  inputId: string;
  relationOptions: ManagedRelationOptions;
}) {
  if (field.type === "boolean") {
    return (
      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#e5ebe6] bg-[#fbfcfb] px-3 py-3 text-[11px] font-medium text-[#526158] transition hover:border-[#cbd9ce]">
        <span>{field.label}</span>
        <input
          checked={Boolean(value)}
          className="peer sr-only"
          id={inputId}
          onChange={(event) => onChange(event.target.checked)}
          type="checkbox"
        />
        <span className="relative h-6 w-11 shrink-0 rounded-full bg-[#dce3dd] transition peer-checked:bg-[#4b8a63] after:absolute after:right-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:content-[''] peer-checked:after:-translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-[#a9c5b2] peer-focus-visible:ring-offset-2" />
      </label>
    );
  }
  if (field.type === "datetime") {
    return (
      <JalaliDatePicker
        label={field.label}
        onChange={onChange}
        placeholder="انتخاب تاریخ"
        value={String(value ?? "")}
      />
    );
  }
  if (field.reference) {
    return (
      <SelectControl
        id={inputId}
        onChange={onChange}
        options={relationOptions[field.name] ?? []}
        placeholder={field.nullable ? "بدون پیوند" : "انتخاب کنید"}
        required={field.required}
        value={String(value ?? "")}
      />
    );
  }
  if (field.choices) {
    return (
      <SelectControl
        id={inputId}
        onChange={onChange}
        options={field.choices}
        placeholder="انتخاب کنید"
        required={field.required}
        value={String(value ?? "")}
      />
    );
  }
  if (field.name === "rating") {
    return (
      <div className="grid gap-2">
        <div className="relative">
          <input
            aria-label={field.label}
            className={`${controlClass} pl-14`}
            id={inputId}
            max={5}
            min={1}
            onChange={(event) => onChange(event.target.value)}
            required={field.required}
            step={1}
            type="number"
            value={String(value ?? "")}
          />
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-[#98a39d]">از ۵</span>
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="انتخاب سریع امتیاز">
          <span className="ml-1 text-[9px] font-medium text-[#98a39d]">امتیاز سریع</span>
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              aria-label={`${rating} از ۵`}
              aria-pressed={Number(value) === rating}
              className={`grid h-8 w-8 place-items-center rounded-lg text-base transition ${Number(value) >= rating ? "bg-[#fbf4e7] text-[#bd8a2c]" : "bg-[#f5f7f5] text-[#b8c0bb] hover:bg-[#fbf4e7] hover:text-[#bd8a2c]"}`}
              key={rating}
              onClick={() => onChange(String(rating))}
              type="button"
            >
              ★
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (fileFields.has(field.name)) {
    return (
      <FilePicker
        id={inputId}
        label={field.label}
        onChange={onChange}
        required={field.required}
        allowVideo={field.name === "link"}
        value={String(value ?? "")}
      />
    );
  }
  if (field.type === "json" || largeTextFields.has(field.name)) {
    return (
      <textarea
        className={`${controlClass} min-h-28 resize-y py-2`}
        dir={field.type === "json" ? "ltr" : undefined}
        id={inputId}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.type === "json" ? "ساختار معتبر JSON وارد کنید..." : undefined}
        required={field.required}
        spellCheck={field.type !== "json"}
        value={String(value ?? "")}
      />
    );
  }
  const isTomanField = ["target", "donated", "amount", "price_toman"].includes(field.name);
  const input = (
    <input
      className={`${controlClass} ${isTomanField ? "pr-16" : ""}`}
      dir={field.name.includes("slug") || field.name.includes("url") || field.name === "email" ? "ltr" : undefined}
      id={inputId}
      maxLength={field.type === "text" ? 5000 : undefined}
      min={field.name === "amount" ? 1 : field.name === "price_toman" ? 0 : undefined}
      onChange={(event) => onChange(event.target.value)}
      required={field.required}
      step={field.type === "number" ? 1 : undefined}
      type={field.type === "number" ? "number" : "text"}
      value={String(value ?? "")}
    />
  );
  if (!isTomanField) return input;
  return (
    <div className="relative">
      {input}
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#98a39d]">تومان</span>
    </div>
  );
}

export default function DataRecordForm({
  table,
  row,
  relationOptions = {},
}: {
  table: ManagedTable;
  row?: DataRow;
  relationOptions?: ManagedRelationOptions;
}) {
  const router = useRouter();
  const editing = Boolean(row);
  const [values, setValues] = useState<Record<string, unknown>>(() => initialValues(table, row));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      (table.name === "transactions" || table.name === "reviews") &&
      Boolean(values.campaign_id) === Boolean(values.poyesh_id)
    ) {
      setError("یک کمپین یا یک پویش را انتخاب کنید.");
      return;
    }
    setSaving(true);
    setError("");
    const body = Object.fromEntries(
      Object.entries(values).map(([key, value]) => {
        const field = table.fields.find((item) => item.name === key);
        if (field?.type === "number" && value !== "") return [key, Number(value)];
        return [key, value];
      }),
    );
    try {
      const response = await fetch(
        editing ? `/api/data/${table.name}/${String(row?.id)}` : `/api/data/${table.name}`,
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(
          typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
            ? result.error
            : "ذخیره اطلاعات انجام نشد.",
        );
        return;
      }
      router.push(`/${table.route}`);
      router.refresh();
    } catch {
      setError("ذخیره اطلاعات انجام نشد. اتصال سرور را بررسی کنید.");
    } finally {
      setSaving(false);
    }
  }

  const editableFields = table.fields.filter(
    (field) => !field.readOnly && field.name !== "id",
  );
  const formSections = sectionDefinitions
    .map((section) => ({
      ...section,
      fields: editableFields.filter(section.includes),
    }))
    .filter((section) => section.fields.length > 0);
  const previewTitleField =
    table.fields.find((field) =>
      ["title", "name", "full_name", "label", "reviewer_name", "donor_name"].includes(field.name),
    ) ?? table.fields.find((field) => field.name === table.searchFields[0]);
  const previewDescriptionField = table.fields.find((field) =>
    ["summary", "excerpt", "desc", "description", "subject", "details"].includes(field.name),
  );
  const slugField = editableFields.find((field) => field.name === "slug");
  const statusField = table.fields.find((field) => field.name === "status");
  const titleValue = previewTitleField ? values[previewTitleField.name] : "";
  const descriptionValue = previewDescriptionField
    ? values[previewDescriptionField.name]
    : "";
  const requiredFields = editableFields.filter((field) => field.required);
  const completedRequiredFields = requiredFields.filter((field) => {
    const value = values[field.name];
    return value !== undefined && value !== null && value !== "";
  }).length;
  const completion =
    requiredFields.length > 0
      ? Math.round((completedRequiredFields / requiredFields.length) * 100)
      : 100;
  const previewDetails = editableFields
    .filter((field) =>
      ["category", "kind", "target", "donated", "amount", "price_toman"].includes(field.name),
    )
    .filter((field) => values[field.name] !== undefined && values[field.name] !== "")
    .slice(0, 3);
  const statusValue = statusField ? String(values.status ?? "") : "";
  const statusLabel =
    statusField?.choices?.find((choice) => choice.value === statusValue)?.label ??
    statusValue;

  return (
    <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <form
        className="grid gap-4 rounded-2xl border border-[#e5ebe6] bg-white p-4 shadow-[0_8px_28px_rgba(35,64,48,.045)] sm:p-6 lg:p-7"
        onSubmit={submit}
      >
        <div className="flex items-start gap-3 border-b border-[#edf0ec] pb-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#edf4ef] text-[#4f8066]">
            <Icon name={editing ? "settings" : "box"} size={19} />
          </span>
          <div>
            <span className="text-[10px] font-bold text-[#769080]">
              {editing ? "به‌روزرسانی اطلاعات" : "ایجاد رکورد"}
            </span>
            <h2 className="mb-0 mt-1 text-sm font-extrabold text-[#34443b]">
              {editing ? `ویرایش ${table.label}` : `اطلاعات ${table.label} جدید`}
            </h2>
            <p className="mb-0 mt-1 text-[10px] leading-5 text-[#98a39d]">
              فیلدهای ستاره‌دار الزامی هستند. تغییرات پیش از ذخیره در پیش‌نمایش کنار فرم دیده می‌شوند.
            </p>
          </div>
        </div>

        {formSections.map((section, index) => (
          <section className="rounded-2xl border border-[#e9eeea] bg-[#fcfdfc] p-4 sm:p-5" key={section.title}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="m-0 text-xs font-extrabold text-[#34443b]">{section.title}</h3>
                <p className="mb-0 mt-1 text-[10px] leading-5 text-[#98a39d]">{section.description}</p>
              </div>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-[10px] font-bold text-[#718077]">
                {String(index + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {section.fields.map((field) => (
                <div
                  className={`grid content-start gap-2 text-[11px] font-bold text-[#526158] ${
                    field.type === "json" ||
                    largeTextFields.has(field.name) ||
                    fileFields.has(field.name) ||
                    field.type === "boolean"
                      ? "sm:col-span-2"
                      : ""
                  }`}
                  key={field.name}
                >
                  {field.type !== "boolean" && field.type !== "datetime" && (
                    <label htmlFor={`record-field-${field.name}`}>
                      {field.label}{field.required ? " *" : ""}
                    </label>
                  )}
                  <FieldInput
                    field={field}
                    inputId={`record-field-${field.name}`}
                    relationOptions={relationOptions}
                    onChange={(value) =>
                      setValues((current) => ({ ...current, [field.name]: value }))
                    }
                    value={values[field.name]}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}

        {error && (
          <p className="m-0 rounded-xl border border-[#f2ded9] bg-[#fff6f4] px-4 py-3 text-xs leading-5 text-[#b34e42]" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse justify-end gap-2 border-t border-[#edf0ec] pt-4 sm:flex-row">
          <Link
            className="flex h-11 items-center justify-center rounded-xl border border-[#e5ebe6] bg-white px-5 text-xs font-semibold text-[#748078] no-underline transition hover:bg-[#f7f9f7] sm:h-10"
            href={`/${table.route}`}
          >
            انصراف
          </Link>
          <button
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#286747] px-6 text-xs font-bold text-white shadow-[0_4px_12px_rgba(40,103,71,.14)] transition hover:bg-[#20583c] disabled:cursor-not-allowed disabled:opacity-60 sm:h-10"
            disabled={saving}
            type="submit"
          >
            <Icon name={saving ? "calendar" : "arrow"} size={16} />
            {saving ? "در حال ذخیره..." : editing ? "ذخیره تغییرات" : "ایجاد و ذخیره"}
          </button>
        </div>
      </form>

      <aside className="grid gap-3 xl:sticky xl:top-[94px]">
        <article className="overflow-hidden rounded-2xl border border-[#e5ebe6] bg-white shadow-[0_8px_28px_rgba(35,64,48,.04)]">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#286747] to-[#17452f] p-5 text-white">
            <span aria-hidden="true" className="absolute -left-10 -top-12 h-32 w-32 rounded-full border-[18px] border-white/[0.06]" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[9px] font-semibold text-[#dcebe0]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#a5d6ad]" />
                پیش‌نمایش زنده
              </span>
              <p className="mb-1 mt-4 text-[10px] text-[#c8ddd0]">{table.label}</p>
              <h3 className="m-0 truncate text-base font-extrabold">
                {String(titleValue ?? "").trim() || `عنوان ${table.label}`}
              </h3>
              <p className="mb-0 mt-2 line-clamp-3 min-h-[42px] text-[10px] leading-5 text-[#c8ddd0]">
                {String(descriptionValue ?? "").trim() || "توضیحات این بخش پس از تکمیل فرم نمایش داده می‌شود."}
              </p>
              {statusField && (
                <span className="mt-4 inline-flex rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[9px] text-white">
                  {statusLabel || "وضعیت انتخاب نشده"}
                </span>
              )}
            </div>
          </div>
          <div className="p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-[#718077]">تکمیل فیلدهای الزامی</span>
              <strong className="text-[10px] text-[#34443b]">
                {completedRequiredFields.toLocaleString("fa-IR")} از {requiredFields.length.toLocaleString("fa-IR")}
              </strong>
            </div>
            <div
              aria-label={`تکمیل ${completion} درصد از فیلدهای الزامی`}
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={completion}
              className="h-2 overflow-hidden rounded-full bg-[#edf2ee]"
              role="progressbar"
            >
              <div className="h-full rounded-full bg-gradient-to-l from-[#4d9166] to-[#85b795] transition-[width]" style={{ width: `${completion}%` }} />
            </div>
          </div>
        </article>

        {previewDetails.length > 0 && (
          <article className="rounded-2xl border border-[#e5ebe6] bg-white p-4 shadow-[0_6px_20px_rgba(35,64,48,.03)]">
            <h3 className="m-0 text-xs font-extrabold text-[#34443b]">خلاصه اطلاعات</h3>
            <dl className="mb-0 mt-3 grid gap-3">
              {previewDetails.map((field) => (
                <div className="flex items-start justify-between gap-3" key={field.name}>
                  <dt className="text-[10px] text-[#98a39d]">{field.label}</dt>
                  <dd className="m-0 max-w-[65%] truncate text-left text-[10px] font-semibold text-[#526158]">
                    {String(values[field.name] ?? "—")}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        )}

        {slugField && (
          <article className="rounded-2xl border border-[#e5ebe6] bg-white p-4 shadow-[0_6px_20px_rgba(35,64,48,.03)]">
            <span className="block text-[9px] font-bold text-[#98a39d]">نشانی یکتا</span>
            <code className="mt-2 block break-all rounded-lg bg-[#f7f9f7] px-3 py-2 text-left text-[10px] text-[#526158]" dir="ltr">
              {String(values[slugField.name] ?? "").trim() || "slug"}
            </code>
          </article>
        )}

        <div className="flex items-start gap-3 rounded-2xl border border-[#e5ebe6] bg-[#f8faf8] p-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-[#4f8066]">
            <Icon name="heart" size={16} />
          </span>
          <p className="m-0 text-[10px] leading-5 text-[#718077]">
            پیش از ذخیره، وضعیت و نشانی‌های واردشده را یک‌بار بررسی کنید.
          </p>
        </div>
      </aside>
    </div>
  );
}
