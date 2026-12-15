export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export function shortINR(n) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return `₹${Math.round(n)}`;
}

export function niceMax(value) {
  if (value <= 0) return 100;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const residual = value / magnitude;
  let nice;
  if (residual <= 1) nice = 1;
  else if (residual <= 2) nice = 2;
  else if (residual <= 5) nice = 5;
  else nice = 10;
  return nice * magnitude;
}

export function timeAgo(dateStr) {
  if (!dateStr) return "";
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

export function countRecent(items) {
  const now = Date.now();
  return items.filter((i) => {
    const t = new Date(i.createdAt || i.created_at).getTime();
    return !Number.isNaN(t) && now - t <= WEEK;
  }).length;
}

export function computeGrowth(items) {
  const recent = countRecent(items);
  const prior = items.length - recent;
  if (prior <= 0) return recent > 0 ? "New" : "0%";
  return `+${((recent / prior) * 100).toFixed(1)}%`;
}

export function fmtDate(d) {
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "—";
  return `${String(dt.getDate()).padStart(2, "0")} ${MONTHS[dt.getMonth()].slice(0, 3)} ${dt.getFullYear()}`;
}

export function fmtTime(d) {
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  const h = dt.getHours();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
