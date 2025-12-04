/* eslint-disable no-console */
/**
 * Logger utility that only logs in development mode
 * Use this instead of console methods directly to avoid ESLint errors
 */

const isDev = process.env.NODE_ENV === "development";

export const logger = {
  log: (...args: unknown[]) => {
    if (isDev) console.log(...args);
  },
  info: (...args: unknown[]) => {
    if (isDev) console.info(...args);
  },
  warn: (...args: unknown[]) => {
    if (isDev) console.warn(...args);
  },
  error: (...args: unknown[]) => {
    if (isDev) console.error(...args);
  },
  debug: (...args: unknown[]) => {
    if (isDev) console.debug(...args);
  },
  trace: (...args: unknown[]) => {
    if (isDev) console.trace(...args);
  },
  table: (data: unknown) => {
    if (isDev) console.table(data);
  },
  group: (...args: unknown[]) => {
    if (isDev) console.group(...args);
  },
  groupCollapsed: (...args: unknown[]) => {
    if (isDev) console.groupCollapsed(...args);
  },
  groupEnd: () => {
    if (isDev) console.groupEnd();
  },
  time: (label: string) => {
    if (isDev) console.time(label);
  },
  timeEnd: (label: string) => {
    if (isDev) console.timeEnd(label);
  },
  timeLog: (label: string, ...args: unknown[]) => {
    if (isDev) console.timeLog(label, ...args);
  },
};
