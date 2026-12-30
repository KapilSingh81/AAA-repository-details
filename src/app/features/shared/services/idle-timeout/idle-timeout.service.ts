import { Injectable } from '@angular/core';

/** Itni der koi activity na ho to user logout ho jata hai. */
export const IDLE_LIMIT_MS = 15 * 60 * 1000;

const STORAGE_KEY = 'aaa-last-activity';
const CHECK_EVERY_MS = 10 * 1000;
const WRITE_EVERY_MS = 5 * 1000;
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];

/**
 * Last activity localStorage mein rehti hai, isliye saare tabs ek hi timer share karte hain:
 * ek tab mein kaam karne se doosra tab logout nahi hota.
 */
@Injectable({
  providedIn: 'root',
})
export class IdleTimeoutService {
  private timer: ReturnType<typeof setInterval> | null = null;
  private onTimeout: () => void = () => {};
  private lastWrite = 0;

  start(onTimeout: () => void): void {
    this.onTimeout = onTimeout;
    if (this.timer) return;
    // Naya session: pichle session ka purana time turant logout na kara de
    this.markActive();
    ACTIVITY_EVENTS.forEach((name) =>
      window.addEventListener(name, this.onActivity, { passive: true, capture: true }),
    );
    document.addEventListener('visibilitychange', this.check);
    this.timer = setInterval(this.check, CHECK_EVERY_MS);
  }

  stop(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
    ACTIVITY_EVENTS.forEach((name) =>
      window.removeEventListener(name, this.onActivity, { capture: true }),
    );
    document.removeEventListener('visibilitychange', this.check);
  }

  private markActive(): void {
    this.lastWrite = Date.now();
    localStorage.setItem(STORAGE_KEY, String(this.lastWrite));
  }

  isExpired(): boolean {
    const last = Number(localStorage.getItem(STORAGE_KEY));
    return last > 0 && Date.now() - last >= IDLE_LIMIT_MS;
  }

  private onActivity = (): void => {
    // Laptop sleep se uthne par pehla mouse move expired session ko zinda na kare
    if (this.isExpired()) {
      this.check();
      return;
    }
    if (Date.now() - this.lastWrite >= WRITE_EVERY_MS) this.markActive();
  };

  private check = (): void => {
    if (!this.timer || !this.isExpired()) return;
    this.stop();
    this.onTimeout();
  };
}
