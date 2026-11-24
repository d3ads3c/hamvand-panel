"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastVariant = "success" | "error" | "info";
type Toast = {
  id: number;
  message: string;
  variant: ToastVariant;
};
type ToastOptions = {
  duration?: number;
};
type ToastContextValue = {
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const variantStyles: Record<
  ToastVariant,
  { icon: string; className: string }
> = {
  success: {
    icon: "✓",
    className: "border-[#cfe4d5] bg-[#f2faf4] text-[#317253]",
  },
  error: {
    icon: "!",
    className: "border-[#f0d2cf] bg-[#fff6f5] text-[#b84b42]",
  },
  info: {
    icon: "i",
    className: "border-[#d3e2ed] bg-[#f4f9fc] text-[#3f6e8c]",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, variant: ToastVariant, options?: ToastOptions) => {
      const id = nextId.current + 1;
      nextId.current = id;
      setToasts((current) => [...current, { id, message, variant }]);

      const duration = options?.duration ?? 4000;
      if (duration > 0) {
        timers.current.set(id, window.setTimeout(() => dismiss(id), duration));
      }
    },
    [dismiss],
  );

  const success = useCallback(
    (message: string, options?: ToastOptions) =>
      addToast(message, "success", options),
    [addToast],
  );
  const error = useCallback(
    (message: string, options?: ToastOptions) =>
      addToast(message, "error", options),
    [addToast],
  );
  const info = useCallback(
    (message: string, options?: ToastOptions) =>
      addToast(message, "info", options),
    [addToast],
  );

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ success, error, info }}>
      {children}
      <div
        aria-label="اعلان‌ها"
        className="fixed right-4 top-4 z-[200] flex w-[min(24rem,calc(100vw_-_2rem))] flex-col gap-3"
      >
        {toasts.map((toast) => {
          const style = variantStyles[toast.variant];
          return (
            <div
              key={toast.id}
              role={toast.variant === "error" ? "alert" : "status"}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-[0_12px_30px_rgba(35,64,48,.12)] ${style.className}`}
            >
              <span
                aria-hidden="true"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-current/10 text-xs font-bold"
              >
                {style.icon}
              </span>
              <p className="min-w-0 flex-1 leading-6">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="بستن اعلان"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-current/70 transition hover:bg-black/5 hover:text-current"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
