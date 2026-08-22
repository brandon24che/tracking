// Shared helpers

export const STATUSES = [
  "Pending Pickup",
  "Picked Up",
  "In Transit",
  "Out for Delivery",
  "Delivered",
  "Delayed"
];

export function statusPillClass(status) {
  if (status === "Delivered" || status === "In Transit" || status === "Picked Up" || status === "Out for Delivery") return "pill live";
  if (status === "Delayed") return "pill alert live";
  return "pill idle";
}

// Generates a human-friendly tracking number, e.g. TRK-7C4H-9382
export function generateTrackingNumber() {
  const year = new Date().getFullYear().toString().slice(-2);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I ambiguity
  let block = "";
  for (let i = 0; i < 4; i++) block += chars[Math.floor(Math.random() * chars.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TL${year}-${block}-${num}`;
}

export function formatDate(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString(undefined, {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

export function showToast(message, type = "") {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 3200);
}

export function copyToClipboard(text) {
  navigator.clipboard?.writeText(text);
}

// Generates a short driver access code, e.g. 7QQK2R
export function generateDriverCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}
