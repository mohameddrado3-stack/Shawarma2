let activeToast: HTMLDivElement | null = null;
let dismissTimer = 0;

export function showToast(message: string, duration = 2400): void {
  if (typeof document === 'undefined') return;
  if (activeToast) activeToast.remove();
  window.clearTimeout(dismissTimer);

  const toast = document.createElement('div');
  toast.className = 'app-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = message;
  document.body.append(toast);
  activeToast = toast;
  requestAnimationFrame(() => toast.classList.add('is-visible'));

  dismissTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
    window.setTimeout(() => {
      if (activeToast === toast) activeToast = null;
      toast.remove();
    }, 220);
  }, Math.max(600, duration));
}