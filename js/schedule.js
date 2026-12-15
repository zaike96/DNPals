// Scheduling helpers. All schedules are stored in SEA server time (GMT+8,
// Asia/Manila), and shown both in server time and in the viewer's own time.
const H = 3600e3;
const OFFSET = 8 * H; // GMT+8, no daylight saving
export const SERVER_TZ = 'Asia/Manila';
export const SERVER_LABEL = 'GMT+8';
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // show Monday first
export const TIME_CHOICES = ['12:00', '15:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];

const pad = (n) => String(n).padStart(2, '0');
export const parseTime = (t) => { const [h, m] = String(t || '').split(':').map(Number); return [h || 0, m || 0]; };

// Server-time calendar date (YYYY-MM-DD) of a moment.
export const serverDate = (ms) => { const d = new Date(ms + OFFSET); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };

// Next runs for a weekly schedule. Returns [{ at: Date, date: 'YYYY-MM-DD' }].
// A run counts as "upcoming" until 2 hours after it starts.
export function nextRuns(days = [], time, count = 4, from = Date.now()) {
  if (!days.length || !time) return [];
  const [hh, mm] = parseTime(time);
  const out = [];
  const today = new Date(from + OFFSET);
  for (let i = 0; i < 21 && out.length < count; i++) {
    const at = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i, hh, mm) - OFFSET;
    const weekday = new Date(at + OFFSET).getUTCDay();
    if (days.includes(weekday) && at > from - 2 * H) out.push({ at: new Date(at), date: serverDate(at) });
  }
  return out;
}

// "Every Sat & Sun at 9:00 PM (GMT+8)"
export function describeWeekly(days = [], time) {
  if (!days.length || !time) return 'No weekly schedule yet';
  const ordered = DAY_ORDER.filter((d) => days.includes(d)).map((d) => DAYS[d]);
  const list = ordered.length === 7 ? 'day' : ordered.length > 1 ? `${ordered.slice(0, -1).join(', ')} & ${ordered.at(-1)}` : ordered[0];
  return `Every ${list} at ${timeLabel(time)} (${SERVER_LABEL})`;
}

export const timeLabel = (t) => { const [h, m] = parseTime(t); return new Date(Date.UTC(2000, 0, 1, h, m)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }); };

// Show a moment in server time, plus the viewer's local time if it differs.
export function bothTimes(date) {
  const opts = { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
  const server = date.toLocaleString(undefined, { ...opts, timeZone: SERVER_TZ });
  const local = date.toLocaleString(undefined, opts);
  const sameZone = -new Date().getTimezoneOffset() === 480;
  return { server: `${server} (${SERVER_LABEL})`, local: sameZone ? '' : `${local} your time` };
}

// Weekly repeating calendar event (Google link + .ics), 1 hour per run.
const stamp = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const RR = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
function rrule(days, time) {
  const [hh] = parseTime(time);
  const shift = hh - 8 < 0 ? -1 : 0; // server time before 8 AM falls on the previous UTC day
  return `RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => RR[(d + shift + 7) % 7]).join(',')}`;
}
export function weeklyGoogleUrl(p, details) {
  const first = nextRuns(p.schedule_days, p.schedule_time, 1)[0];
  if (!first) return null;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `DNPals: ${p.title}`, dates: `${stamp(first.at)}/${stamp(first.at.getTime() + H)}`, details, recur: rrule(p.schedule_days, p.schedule_time) });
  return `https://calendar.google.com/calendar/render?${q}`;
}
export function weeklyIcs(p, details) {
  const first = nextRuns(p.schedule_days, p.schedule_time, 1)[0];
  if (!first) return null;
  const esc = (t) => String(t).replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DNPals//Party Finder//EN', 'BEGIN:VEVENT',
    `UID:${p.id}-weekly@dnpals`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(first.at)}`, `DTEND:${stamp(first.at.getTime() + H)}`,
    rrule(p.schedule_days, p.schedule_time), `SUMMARY:${esc(`DNPals: ${p.title}`)}`, `DESCRIPTION:${esc(details)}`,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Your Dragon Nest run starts in 15 minutes', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
