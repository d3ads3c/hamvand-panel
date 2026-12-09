"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilePicker } from "@/components/file-picker";
import { JalaliDatePicker } from "@/components/jalali-date-picker";
import type { ManagedField, ManagedTable } from "@/lib/data-management";
import type { ManagedRelationOptions } from "@/lib/managed-records";

type DataRow = Record<string, unknown>;

const controlClass =
  "min-h-10 w-full rounded-[8px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none focus:border-[#8fb39f]";
const fileFields = new Set(["image_url", "img", "link"]);
const largeTextFields = new Set([
  "desc", "description", "body", "details", "summary", "excerpt", "features",
  "options_schema", "source_note",
]);

function initialValues(table: ManagedTable, row?: DataRow) {
  return Object.fromEntries(
    table.fields
      .filter((field) => !field.readOnly && field.name !== "id")
      .map((field) => {
        const value = row?.[field.name];
        if (value === undefined || value === null) {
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
      <label className="flex items-center gap-2 text-[11px] font-medium text-[#526158]">
        <input
          checked={Boolean(value)}
          className="h-4 w-4 accent-[#317253]"
          id={inputId}
          onChange={(event) => onChange(event.target.checked)}
          type="checkbox"
        />
        {field.label}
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
      <select
        className={controlClass}
        id={inputId}
        onChange={(event) => onChange(event.target.value)}
        required={field.required}
        value={String(value ?? "")}
      >
        <option value="">بدون پیوند</option>
        {(relationOptions[field.name] ?? []).map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    );
  }
  if (field.choices) {
    return (
      <select
        className={controlClass}
        id={inputId}
        onChange={(event) => onChange(event.target.value)}
        required={field.required}
        value={String(value ?? "")}
      >
        <option value="">انتخاب کنید</option>
        {field.choices.map((choice) => (
          <option key={choice.value} value={choice.value}>{choice.label}</option>
        ))}
      </select>
    );
  }
  if (fileFields.has(field.name)) {
    return (
      <FilePicker
        label={field.label}
        onChange={onChange}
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
        required={field.required}
        value={String(value ?? "")}
      />
    );
  }
  return (
    <input
      className={controlClass}
      dir={field.name.includes("slug") || field.name.includes("url") || field.name === "email" ? "ltr" : undefined}
      id={inputId}
      maxLength={field.type === "text" ? 5000 : undefined}
      onChange={(event) => onChange(event.target.value)}
      required={field.required}
      step={field.type === "number" ? "any" : undefined}
      type={field.type === "number" ? "number" : "text"}
      value={String(value ?? "")}
    />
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

  return (
    <form
      className="mt-6 grid gap-5 rounded-[14px] border border-[#e8ede8] bg-white p-4 shadow-[0_3px_15px_rgba(35,64,48,.025)] sm:p-6"
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {editableFields.map((field) => (
          <div
            className={`grid content-start gap-2 text-[11px] font-bold text-[#657269] ${
              field.type === "json" || largeTextFields.has(field.name)
                ? "sm:col-span-2"
                : ""
            }`}
            key={field.name}
          >
            {field.type !== "boolean" && (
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
      {error && (
        <p className="m-0 rounded-[8px] bg-[#fff1ef] px-3 py-2.5 text-xs leading-5 text-[#b34e42]" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-[#edf0ec] pt-4">
        <Link
          className="flex h-10 items-center rounded-[8px] border border-[#e5ebe6] bg-white px-4 text-xs font-semibold text-[#748078] no-underline"
          href={`/${table.route}`}
        >
          انصراف
        </Link>
        <button
          className="h-10 rounded-[8px] bg-[#317253] px-5 text-xs font-bold text-white disabled:opacity-60"
          disabled={saving}
          type="submit"
        >
          {saving ? "در حال ذخیره..." : "ذخیره"}
        </button>
      </div>
    </form>
  );
}
