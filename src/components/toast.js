let toastTimer = null;

export function showToast(message, duration = 2600) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  root.innerHTML = `<div class="toast">${message}</div>`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    root.innerHTML = '';
  }, duration);
}
