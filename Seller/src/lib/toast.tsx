import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

type ToastType = "success" | "error" | "info";
type ToastItem = { id: number; message: string; type: ToastType };

type ToastContextType = {
  showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const safeMsg = String(message || "").trim() || "Terjadi kendala. Silakan coba lagi.";
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, message: safeMsg, type }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-50 flex flex-col gap-2.5 max-w-[calc(100vw-2rem)] sm:max-w-sm pointer-events-none">
        {items.map((item) => {
          const badgeColor =
            item.type === "success"
              ? "bg-success"
              : item.type === "error"
              ? "bg-danger"
              : "bg-info";
          const symbol = item.type === "success" ? "✓" : item.type === "error" ? "!" : "i";
          return (
            <div
              key={item.id}
              className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-ink text-white text-xs sm:text-sm font-semibold shadow-lg"
            >
              <span
                className={`w-5 h-5 rounded-full ${badgeColor} text-white text-[11px] font-extrabold flex items-center justify-center shrink-0`}
              >
                {symbol}
              </span>
              <span className="leading-snug">{item.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam ToastProvider");
  return ctx;
}
