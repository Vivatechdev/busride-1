import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);

export async function startBrowserMocks(): Promise<void> {
  if (typeof window === "undefined") return;
  await worker.start({
    quiet: true,
    onUnhandledRequest: "bypass",
    waitUntilReady: true,
    serviceWorker: {
      url: "/mockServiceWorker.js",
    },
  });

  if ("serviceWorker" in navigator && !navigator.serviceWorker.controller) {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 150);
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
  }
}
