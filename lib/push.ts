import * as webpush from "web-push";

let configured = false;
function configure() {
  if (configured) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:hello@forge66.app",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );
  configured = true;
}

export interface Sub {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Returns "sent", "gone" (subscription expired, delete it) or "failed". */
export async function sendPush(sub: Sub, payload: { title: string; body: string; url?: string; tag?: string }) {
  if (!process.env.VAPID_PRIVATE_KEY || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
    console.error("push not configured: VAPID keys missing");
    return "failed" as const;
  }
  configure();
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60 }
    );
    return "sent" as const;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) return "gone" as const;
    console.error("push failed", code, (e as Error).message);
    return "failed" as const;
  }
}
