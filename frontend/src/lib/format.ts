const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const toNumber = (value: string | number): number => Number(value);

/** 3.5 ou "3.50" -> "R$ 3,50" */
export const formatMoney = (value: string | number): string => currency.format(toNumber(value));

/** "09:40:00" -> "09:40" */
export const formatTime = (time: string): string => time.slice(0, 5);

/** ("09:40:00", "09:55:00") -> "09:40–09:55" */
export const formatTimeRange = (start: string, end: string): string =>
  `${formatTime(start)}–${formatTime(end)}`;

/** "07:00:00" -> "7h" e "09:30:00" -> "9h30" (como nos cards do protótipo). */
export const formatHourLabel = (time: string): string => {
  const [hours, minutes] = time.split(":");
  const h = Number(hours);
  return minutes === "00" ? `${h}h` : `${h}h${minutes}`;
};

/** Texto do horário de venda: "Das 7h às 21h" ou "Vendido o dia todo". */
export const formatSaleWindow = (start: string | null, end: string | null): string =>
  start && end ? `Das ${formatHourLabel(start)} às ${formatHourLabel(end)}` : "Vendido o dia todo";

export const firstName = (fullName: string): string => fullName.trim().split(/\s+/)[0] ?? "";

export const greeting = (date: Date = new Date()): string => {
  const hour = date.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
};

/** Data local AAAA-MM-DD (para ?data= das janelas), sem desvio de fuso. */
export const toISODate = (date: Date = new Date()): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** Instante ISO (UTC) -> hora local "09:12", como na linha do tempo do pedido. */
export const formatClock = (iso: string): string =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** "2025-11-24" -> "24/11" */
export const formatDayMonth = (isoDate: string): string => {
  const [, month, day] = isoDate.slice(0, 10).split("-");
  return `${day}/${month}`;
};

/** Tempo decorrido desde um instante ISO: "agora", "8 min" ou "1h05". */
export const formatElapsed = (iso: string, now: Date = new Date()): string => {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, "0")}`;
};
