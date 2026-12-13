/**
 * ──────────────────────────────────────────────────────────
 * QORE® Launch & Coming Soon Configuration
 * 
 * Set IS_COMING_SOON to true to replace all "Log In" & "Start Building"
 * buttons with "Coming Soon" and open a 3-day countdown modal.
 * 
 * When ready to bring back full Login & Signup, simply set:
 *   export const IS_COMING_SOON = false;
 * ──────────────────────────────────────────────────────────
 */

export const IS_COMING_SOON = false;

// 3 days countdown target date
export const LAUNCH_TARGET_DATE = new Date('2026-08-18T02:00:00+03:00').getTime();

export interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export function getLaunchTimeLeft(targetTimestamp: number = LAUNCH_TARGET_DATE): TimeLeft {
  const totalMs = Math.max(0, targetTimestamp - Date.now());
  return {
    days: Math.floor(totalMs / (1000 * 60 * 60 * 24)),
    hours: Math.floor((totalMs / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((totalMs / (1000 * 60)) % 60),
    seconds: Math.floor((totalMs / 1000) % 60),
    totalMs,
  };
}
