"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Left, Right } from "@hugeicons/core-free-icons";

type DateParts = { year: number; month: number; day: number };

const monthNames = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const weekNames = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

function div(a: number, b: number) {
  return ~~(a / b);
}

function mod(a: number, b: number) {
  return a - ~~(a / b) * b;
}

function isLeapJalaali(year: number) {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
    2192, 2262, 2324, 2394, 2456, 3178,
  ];
  const bl = breaks.length;
  let jp = breaks[0];
  let jump = 0;
  let n = 0;
  let i;

  if (year < jp || year >= breaks[bl - 1]) return false;
  for (i = 1; i < bl; i += 1) {
    const jm = breaks[i];
    jump = jm - jp;
    if (year < jm) break;
    jp = jm;
  }
  n = year - jp;
  if (n < jump) jump = mod(n, jump);
  else jump = jump;

  if (jump !== 0) n = n - jump + div(n + jump, jump);
  n = mod(n, 33);
  return (
    n === 1 ||
    n === 5 ||
    n === 9 ||
    n === 13 ||
    n === 17 ||
    n === 22 ||
    n === 26 ||
    n === 30
  );
}

function jalaliMonthLength(year: number, month: number) {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isLeapJalaali(year) ? 30 : 29;
}

function gregorianToJalali(date: Date, timeZone?: string): DateParts {
  const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone,
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => {
    const raw = parts.find((part) => part.type === type)?.value ?? "0";
    const normalized = raw.replace(/[۰-۹]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)),
    );
    return Number(normalized);
  };
  return { year: get("year"), month: get("month"), day: get("day") };
}

function timestampToJalaliDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const { year, month, day } = gregorianToJalali(date, "UTC");
  return `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
}

function jalaliToGregorian(jy: number, jm: number, jd: number) {
  if (jm < 1 || jm > 12 || jd < 1 || jd > jalaliMonthLength(jy, jm)) {
    throw new RangeError(`Invalid Jalali date: ${jy}/${jm}/${jd}`);
  }
  const formatter = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone: "UTC",
  });
  const approximateStart = Date.UTC(jy + 621, 2, 17);
  let yearStart: Date | undefined;
  for (let offset = 0; offset < 10; offset += 1) {
    const date = new Date(approximateStart + offset * 86400000);
    const parts = formatter.formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((part) => part.type === type)?.value);
    if (get("year") === jy && get("month") === 1 && get("day") === 1) {
      yearStart = date;
      break;
    }
  }
  if (!yearStart) throw new RangeError(`Invalid Jalali date: ${jy}/${jm}/${jd}`);

  const daysBeforeMonth =
    jm <= 7 ? (jm - 1) * 31 : 6 * 31 + (jm - 7) * 30;
  return new Date(
    yearStart.getTime() + (daysBeforeMonth + jd - 1) * 86400000,
  );
}

export function jalaliDateToTimestamp(value: string) {
  const normalized = value.replace(/[۰-۹]/g, (digit) =>
    String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)),
  );
  const match = normalized.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!match) throw new RangeError(`Invalid Jalali date: ${value}`);

  const date = jalaliToGregorian(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  );
  return date.toISOString();
}

function toPersianDigits(value: number | string) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

export function JalaliDatePicker({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const today = gregorianToJalali(new Date());
  const selectedDate = timestampToJalaliDate(value);
  const [view, setView] = useState<DateParts>(() => {
    const match = selectedDate.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    return match
      ? {
          year: Number(match[1]),
          month: Number(match[2]),
          day: Number(match[3]),
        }
      : { year: today.year, month: today.month, day: 1 };
  });

  useEffect(() => {
    if (!open) return;

    function updatePosition() {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const width = 280;
      const height = popoverRef.current?.offsetHeight ?? 330;
      const left = Math.min(
        Math.max(12, rect.right - width),
        window.innerWidth - width - 12,
      );
      const top = Math.max(12, rect.top - height - 8);
      setPosition({ top, left });
    }

    updatePosition();
    const frame = window.requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        !rootRef.current?.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const monthLength = jalaliMonthLength(view.year, view.month);
  const gregorianDate = useMemo(
    () => jalaliToGregorian(view.year, view.month, 1),
    [view.year, view.month],
  );
  const startOffset = mod(gregorianDate.getDay() + 1, 7);

  function moveMonth(amount: number) {
    setView((current) => {
      let month = current.month + amount;
      let year = current.year;
      if (month > 12) {
        month = 1;
        year += 1;
      }
      if (month < 1) {
        month = 12;
        year -= 1;
      }
      return { year, month, day: 1 };
    });
  }

  function selectDay(day: number) {
    onChange(
      jalaliDateToTimestamp(
        `${view.year}/${String(view.month).padStart(2, "0")}/${String(day).padStart(2, "0")}`,
      ),
    );
    setView((current) => ({ ...current, day }));
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative">
      <label className="grid gap-2 text-[11px] font-bold text-[#657269]">
        {label}
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="flex h-11 items-center justify-between rounded-[9px] border border-[#e5ebe6] bg-[#fcfdfc] px-3 text-xs font-normal text-[#35463d] outline-none transition focus:border-[#8fb39f] focus:ring-2 focus:ring-[#edf4ef]"
        >
          <span className={selectedDate ? "text-[#35463d]" : "text-[#adb5b0]"}>
            {selectedDate
              ? selectedDate.replace(
                  /\d/g,
                  (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)],
                )
              : placeholder}
          </span>
          <Icon name="calendar" size={17} />
        </button>
      </label>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            className="fixed z-[100] w-[280px] rounded-[12px] border border-[#e5ebe6] bg-white p-3 shadow-[0_16px_40px_rgba(35,64,48,.14)]"
            style={{ top: position.top, left: position.left }}
          >
            <div className="mb-3 flex h-9 items-center justify-between">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                className="grid h-8 w-8 place-items-center rounded-lg text-[#7d8982] hover:bg-[#f3f6f4]"
                aria-label="ماه قبل"
              >
                <HugeiconsIcon icon={Right} size={20} />
              </button>
              <strong className="text-xs text-[#34443b]">
                {monthNames[view.month - 1]} {toPersianDigits(view.year)}
              </strong>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                className="grid h-8 w-8 place-items-center rounded-lg text-[#7d8982] hover:bg-[#f3f6f4]"
                aria-label="ماه بعد"
              >
                <HugeiconsIcon icon={Left} size={20} />
              </button>
            </div>
            <div className="grid grid-cols-7 text-center">
              {weekNames.map((name) => (
                <span
                  key={name}
                  className="h-7 text-[9px] font-bold text-[#adb5b0]"
                >
                  {name}
                </span>
              ))}
              {Array.from({ length: startOffset }, (_, index) => (
                <span key={`empty-${index}`} />
              ))}
              {Array.from({ length: monthLength }, (_, index) => {
                const day = index + 1;
                const selected =
                  selectedDate ===
                  `${view.year}/${String(view.month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
                const isToday =
                  today.year === view.year &&
                  today.month === view.month &&
                  today.day === day;
                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() => selectDay(day)}
                    className={`mx-auto grid h-8 w-8 place-items-center rounded-full text-[10px] transition ${
                      selected
                        ? "bg-[#317253] font-bold text-white"
                        : isToday
                          ? "border border-[#91b19f] text-[#317253]"
                          : "text-[#657269] hover:bg-[#edf4ef]"
                    }`}
                  >
                    {toPersianDigits(day)}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
