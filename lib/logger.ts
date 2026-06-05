/**
 * Production-safe logger.
 * In development: logs to console.
 * In production APK: silently swallows logs (no crashes from logging).
 */
const isDev = __DEV__;

export const logger = {
  info: (msg: string, data?: unknown) => {
    if (isDev) console.log(`[BillMate] ${msg}`, data ?? "");
  },
  warn: (msg: string, data?: unknown) => {
    if (isDev) console.warn(`[BillMate] ${msg}`, data ?? "");
  },
  error: (msg: string, err?: unknown) => {
    if (isDev) console.error(`[BillMate ERROR] ${msg}`, err ?? "");
  },
};
