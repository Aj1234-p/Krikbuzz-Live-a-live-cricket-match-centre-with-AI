import { api } from "./api.js";
import { commentaryLine } from "./commentary.js";

export const alertsSupported = () =>
  typeof window !== "undefined" && "Notification" in window;

const toBytes = (base64) => {
  const raw = atob(
    (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
      .replace(/-/g, "+")
      .replace(/_/g, "/"),
  );
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

// Ask the browser for permission, then try real push (works even when the app is closed).
// If the server has no push keys, fall back to alerts while the app is open.
export async function enableWicketAlerts(matchId) {
  if (!alertsSupported())
    return {
      ok: false,
      message: "This browser does not support notifications.",
    };
  if ((await Notification.requestPermission()) !== "granted")
    return {
      ok: false,
      message:
        "Notifications are blocked. Allow them in your browser settings.",
    };
  // If real push cannot start we still turn on in-app alerts, and say exactly why push is off
  let reason = "";
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (!registration) {
      reason = "the service worker is not running (open the https link, not localhost, and reload once)";
    } else if (!("PushManager" in window)) {
      reason = "this browser has no push support";
    } else {
      const { publicKey } = await api("/api/push/public-key"); // 503 when the server has no VAPID keys
      const subscription =
        (await registration.pushManager.getSubscription()) ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: toBytes(publicKey),
        }));
      await api(`/api/matches/${matchId}/push/subscribe`, {
        method: "POST",
        body: { subscription: subscription.toJSON() },
      });
      return { ok: true, mode: "push" };
    }
  } catch (err) {
    reason = err.status === 503
      ? "the server has no push keys (check VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY on the host, then redeploy)"
      : err.message || "the browser could not subscribe";
  }
  return { ok: true, mode: "local", reason };
}

export async function disableWicketAlerts(matchId) {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await api(`/api/matches/${matchId}/push/subscribe`, {
        method: "DELETE",
        body: { endpoint: subscription.endpoint },
      });
      await subscription.unsubscribe();
    }
  } catch {
    /* nothing to undo */
  }
}

// In-app wicket alert (used when the server cannot push)
export async function showWicketNotification(ball, lang) {
  if (!alertsSupported() || Notification.permission !== "granted") return;
  const title =
    lang === "hi" ? "विकेट!" : lang === "hinglish" ? "Wicket!" : "WICKET!";
  const options = {
    body: commentaryLine(ball, lang),
    tag: `wicket-${ball.seq}`,
    icon: "/icons/icon-192.png",
  };
  const registration = await navigator.serviceWorker?.getRegistration();
  if (registration) registration.showNotification(title, options);
  else new Notification(title, options);
}
