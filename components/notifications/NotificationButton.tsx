"use client";

import { useSyncExternalStore } from "react";
import { Bell } from "pixelarticons/react";

const eventName = "cf3-notification-permission";
const snapshot = () => typeof Notification === "undefined" ? "unsupported" : Notification.permission;

function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener("focus", callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener("focus", callback);
  };
}

export default function NotificationButton({ compact = false }: { compact?: boolean }) {
  const permission = useSyncExternalStore(subscribe, snapshot, () => "default");
  const label = permission === "granted" ? "Alerts enabled" : permission === "denied"
    ? "Alerts blocked by browser" : permission === "unsupported" ? "Alerts unavailable" : "Enable alerts";

  return <button type="button" className="radar-control radar-alert" title={label} aria-label={label}
    disabled={permission !== "default"}
    onClick={async () => {
      if (typeof Notification === "undefined") return;
      try { await Notification.requestPermission(); } catch { /* The browser may decline the request. */ }
      window.dispatchEvent(new Event(eventName));
    }}>
    <Bell width={18} height={18} aria-hidden="true" />{compact ? "Alerts" : label}
  </button>;
}
