import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function maskPhone(phone: string): string {
  if (!phone) return "—";
  const cleaned = phone.trim();
  if (cleaned.length <= 6) return "****";
  return `${cleaned.slice(0, 5)}****${cleaned.slice(-3)}`;
}

export function maskAddress(address: string): string {
  if (!address) return "—";
  const parts = address.split(",");
  if (parts.length > 1) {
    return `••••••, ${parts.slice(1).join(",").trim()}`;
  }
  return `${address.slice(0, 4)}••••••`;
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): void {
  const escape = (val: string | number | boolean | null | undefined) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escape).join(","),
    ...rows.map((row) => row.map(escape).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
