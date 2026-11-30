/*
 * Kattio's service worker: shows Kattio's notifications in a browser that turned them on in the Kattio page
 * (Settings, "Notifications in this browser"), also with no Home Assistant tab open. Clicking one opens the page in
 * that conversation, in a Home Assistant tab that is already open when there is one.
 *
 * Its scope is /kattio_static/ (it only needs push events): Home Assistant's own service worker is left alone.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Kattio";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      tag: data.tag || "kattio",
      renotify: true,
      icon: "/kattio_static/kattio-icon.png",
      data: { url: data.url || "/kattio" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/kattio", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // a tab of this Home Assistant: go there (a full load, so the page opens the conversation)
      for (const tab of tabs) {
        if (new URL(tab.url).origin === self.location.origin && "navigate" in tab) {
          try {
            const opened = await tab.navigate(url);
            if (opened) {
              await opened.focus();
              return;
            }
          } catch {
            // not ours to steer (uncontrolled): open a new one below
          }
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
