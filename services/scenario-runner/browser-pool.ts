import { chromium, type Browser, type BrowserContext } from "playwright";
import { HttpError } from "../../shared/http.ts";
export interface VerificationLease {
  context: BrowserContext;
  release: () => Promise<void>;
}
/** Reuse the process only. Every proof receives a new, empty context and closes it. */
export class VerificationBrowserPool {
  private browser: Browser | undefined;
  private launching: Promise<Browser> | undefined;
  private idleTimer: NodeJS.Timeout | undefined;
  private active = 0;
  private waiters: { resolve: () => void; reject: (error: Error) => void }[] =
    [];
  private disposed = false;
  private launches = 0;
  constructor(
    private readonly limit = 2,
    private readonly idleMs = 60_000,
  ) {
    if (limit < 1 || idleMs < 0)
      throw new Error("Configuración del evaluador no válida.");
  }
  stats() {
    return {
      active: this.active,
      waiting: this.waiters.length,
      launches: this.launches,
      connected: !!this.browser?.isConnected(),
    };
  }
  private async enter() {
    if (this.disposed)
      throw new HttpError(503, "El evaluador se está cerrando.");
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = undefined;
    }
    if (this.active < this.limit) {
      this.active++;
      return;
    }
    await new Promise<void>((resolve, reject) =>
      this.waiters.push({
        resolve: () => {
          this.active++;
          resolve();
        },
        reject,
      }),
    );
  }
  private leave() {
    this.active--;
    const waiter = this.waiters.shift();
    if (waiter && !this.disposed) {
      waiter.resolve();
      return;
    }
    if (this.active === 0 && !this.disposed) {
      this.idleTimer = setTimeout(() => {
        this.idleTimer = undefined;
        const browser = this.browser;
        this.browser = undefined;
        void browser?.close().catch(() => {});
      }, this.idleMs);
      this.idleTimer.unref();
    }
  }
  private async getBrowser(): Promise<Browser> {
    if (this.browser?.isConnected()) return this.browser;
    if (!this.launching) {
      this.launching = chromium
        .launch({ headless: true })
        .then(async (browser) => {
          if (this.disposed) {
            await browser.close();
            throw new Error("Evaluador cerrado.");
          }
          this.launches++;
          this.browser = browser;
          browser.on("disconnected", () => {
            if (this.browser === browser) this.browser = undefined;
          });
          return browser;
        })
        .finally(() => {
          this.launching = undefined;
        });
    }
    try {
      return await this.launching;
    } catch {
      throw new HttpError(
        503,
        "No se pudo iniciar el navegador de comprobación. Conservamos tu progreso; revisa el diagnóstico y vuelve a intentarlo.",
      );
    }
  }
  async acquire(origin: string): Promise<VerificationLease> {
    const allowedOrigin = new URL(origin).origin;
    await this.enter();
    let context: BrowserContext | undefined;
    try {
      const browser = await this.getBrowser();
      context = await browser.newContext({ serviceWorkers: "block" });
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === allowedOrigin
          ? route.continue()
          : route.abort(),
      );
      let released = false;
      const current = context;
      return {
        context: current,
        release: async () => {
          if (released) return;
          released = true;
          try {
            await current.close();
          } finally {
            this.leave();
          }
        },
      };
    } catch (error) {
      try {
        await context?.close();
      } finally {
        this.leave();
      }
      throw error;
    }
  }
  async close() {
    this.disposed = true;
    if (this.idleTimer) clearTimeout(this.idleTimer);
    for (const waiter of this.waiters.splice(0))
      waiter.reject(new HttpError(503, "El evaluador se está cerrando."));
    await this.launching?.catch(() => {});
    const browser = this.browser;
    this.browser = undefined;
    await browser?.close();
  }
}
const pool = new VerificationBrowserPool();
export const verificationContext = (origin: string) => pool.acquire(origin);
export const closeVerificationBrowser = () => pool.close();
