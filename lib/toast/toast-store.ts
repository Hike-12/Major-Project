import type { ToastItem, ToastOptions, ToastType } from "./toast.types";

type Listener = (toasts: ToastItem[]) => void;

class ToastStore {
  private toasts: ToastItem[] = [];
  private listeners = new Set<Listener>();

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.toasts);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      listener([...this.toasts]);
    }
  }

  public show(options: ToastOptions): string {
    const id =
      options.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const duration = options.duration ?? 4000;
    const type: ToastType = options.type ?? "info";

    const item: ToastItem = {
      id,
      title: options.title,
      message: options.message,
      type,
      duration,
      createdAt: Date.now(),
    };

    // Keep maximum 4 concurrent toasts to avoid clutter
    this.toasts = [item, ...this.toasts.filter((t) => t.id !== id)].slice(0, 4);
    this.notify();

    if (duration > 0) {
      setTimeout(() => {
        this.dismiss(id);
      }, duration);
    }

    return id;
  }

  public dismiss(id: string) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }

  public dismissAll() {
    this.toasts = [];
    this.notify();
  }

  public success(
    message: string,
    options?: Omit<ToastOptions, "message" | "type">,
  ): string {
    return this.show({ ...options, message, type: "success" });
  }

  public error(
    message: string,
    options?: Omit<ToastOptions, "message" | "type">,
  ): string {
    return this.show({ ...options, message, type: "error" });
  }

  public info(message: string, options?: Omit<ToastOptions, "message" | "type">): string {
    return this.show({ ...options, message, type: "info" });
  }

  public warning(
    message: string,
    options?: Omit<ToastOptions, "message" | "type">,
  ): string {
    return this.show({ ...options, message, type: "warning" });
  }
}

export const toast = new ToastStore();
