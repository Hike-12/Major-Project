export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  id?: string;
  title?: string;
  message: string;
  type?: ToastType;
  duration?: number; // ms, default 4000
}

export interface ToastItem extends Required<Omit<ToastOptions, "title">> {
  title?: string;
  createdAt: number;
}
