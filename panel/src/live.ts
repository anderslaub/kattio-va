/**
 * The page and the Kattio integration's delivery of what Kattio says by itself (custom_components/kattio/live.py):
 * the page subscribes for live messages and says which conversation it shows, whether it is visible and when it
 * was last used. A message for the open conversation, with someone there, comes here instead of a notification.
 *
 * Also browser notifications (Web Push): the integration's key, this browser's subscription, and Kattio's
 * service worker (kattio-sw.js), which shows them with no Home Assistant tab open.
 */
import type { Hass } from "./assist";

export interface LiveMessage {
  /** "message": for the open conversation; "notice": for another one (or a hidden page), shown as a banner */
  type: "message" | "notice";
  kind: string;
  conversation_id: string | null;
  text: string;
  title?: string;
}

/** Presence is sent at most this often while the page is used (the integration counts a minute as "there") */
const ACTIVE_EVERY_MS = 20_000;

export class LivePage {
  private readonly page = crypto.randomUUID();
  private unsubscribe?: () => Promise<void>;
  private conversationId: string | null = null;
  private lastActive = 0;
  private stopped = false;

  constructor(
    private readonly hass: () => Hass,
    private readonly onMessage: (m: LiveMessage) => void,
  ) {}

  async start(conversationId: string | null, app: boolean): Promise<void> {
    this.conversationId = conversationId;
    try {
      this.unsubscribe = await this.hass().connection.subscribeMessage<LiveMessage>((m) => this.onMessage(m), {
        type: "kattio/subscribe",
        page: this.page,
        conversation_id: conversationId,
        app,
      });
      this.lastActive = Date.now();
      if (this.stopped) void this.stop();
    } catch (err) {
      // an older integration: no live messages, notifications only
      console.info("Kattio: no live messages from Home Assistant", err);
    }
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  async stop(): Promise<void> {
    this.stopped = true;
    document.removeEventListener("visibilitychange", this.onVisibility);
    const u = this.unsubscribe;
    this.unsubscribe = undefined;
    await u?.().catch(() => undefined);
  }

  /** The page shows another conversation (or a new one: null) */
  showing(conversationId: string | null): void {
    if (conversationId === this.conversationId) return;
    this.conversationId = conversationId;
    this.send({ conversation_id: conversationId, active: true });
  }

  /** Someone used the page (typed, tapped, talked): sent now and then, not on every key */
  used(): void {
    if (Date.now() - this.lastActive < ACTIVE_EVERY_MS) return;
    this.send({ active: true });
  }

  private readonly onVisibility = () => {
    const visible = document.visibilityState === "visible";
    this.send({ visible, active: visible });
  };

  private send(update: Record<string, unknown>): void {
    if (!this.unsubscribe) return;
    if (update.active) this.lastActive = Date.now();
    this.hass()
      .callWS({ type: "kattio/presence", page: this.page, ...update })
      .catch(() => undefined);
  }
}

// ------------------------------------------------------------------------------------------ browser notifications

const SW_URL = "/kattio_static/kattio-sw.js";
const SW_SCOPE = "/kattio_static/";

/** Web Push works here: a browser (not the Android app's WebView), on https or localhost */
export function pushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && window.isSecureContext;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  return (await navigator.serviceWorker.getRegistration(SW_SCOPE)) ?? navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
}

/** Whether this browser gets this user's notifications now */
export async function pushEnabled(hass: Hass): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return false;
  const r = await hass.callWS<{ registered: boolean }>({ type: "kattio/push/key", endpoint: sub.endpoint });
  return r.registered;
}

const PUSH_OFF = "kattio.push.off";
const PUSH_DISMISSED = "kattio.push.dismissed";
/** After the permission question was dismissed (not answered), it isn't asked again for this long */
const ASK_AGAIN_MS = 7 * 24 * 3600_000;

function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // private window: asked again next time
  }
}

/**
 * Notifications on by themselves on the Kattio page: unless turned off in this browser (the settings switch) or
 * blocked. Browsers only ask for permission after a tap or a key press, so the question waits for the first one;
 * with permission already given, this browser is registered at once. Returns a function that stops waiting.
 */
export function autoPush(hass: () => Hass): () => void {
  const none = () => undefined;
  if (!pushSupported() || stored(PUSH_OFF) === "1" || Notification.permission === "denied") return none;
  if (Notification.permission === "granted") {
    void pushEnabled(hass())
      .then((on) => (on ? undefined : setPush(hass(), true)))
      .catch((err) => console.info("Kattio: browser notifications not registered", err));
    return none;
  }
  const dismissed = Number(stored(PUSH_DISMISSED) || 0);
  if (Date.now() - dismissed < ASK_AGAIN_MS) return none;
  const stop = () => {
    document.removeEventListener("pointerup", ask, true);
    document.removeEventListener("keydown", ask, true);
  };
  const ask = () => {
    stop();
    void Notification.requestPermission().then((answer) => {
      if (answer === "default") store(PUSH_DISMISSED, String(Date.now()));
      if (answer !== "granted") return;
      return setPush(hass(), true).catch((err) => console.info("Kattio: browser notifications not registered", err));
    });
  };
  document.addEventListener("pointerup", ask, true);
  document.addEventListener("keydown", ask, true);
  return stop;
}

/** Turn this browser's notifications on (asks for permission) or off. Throws with a reason to show. */
export async function setPush(hass: Hass, on: boolean, remember = true): Promise<void> {
  if (remember) store(PUSH_OFF, on ? null : "1");
  const reg = await registration();
  const existing = await reg.pushManager.getSubscription();
  if (!on) {
    if (existing) {
      await hass.callWS({ type: "kattio/push/unregister", endpoint: existing.endpoint }).catch(() => undefined);
      await existing.unsubscribe();
    }
    return;
  }
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("Notifications are blocked for this site in the browser's settings.");
  }
  const { public_key } = await hass.callWS<{ public_key: string }>({ type: "kattio/push/key" });
  const key = base64UrlToBytes(public_key);
  let sub = existing;
  // a subscription made with another key (a reinstalled integration) is replaced
  if (sub && !sameKey(sub.options.applicationServerKey, key)) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const json = sub.toJSON();
  await hass.callWS({
    type: "kattio/push/register",
    subscription: { endpoint: json.endpoint, keys: json.keys },
    label: browserLabel(),
  });
}

function base64UrlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function sameKey(a: ArrayBuffer | null | undefined, b: Uint8Array): boolean {
  if (!a) return false;
  const x = new Uint8Array(a);
  return x.length === b.length && x.every((v, i) => v === b[i]);
}

/** "Firefox on Linux": so the list of browsers can be told apart */
function browserLabel(): string {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}
