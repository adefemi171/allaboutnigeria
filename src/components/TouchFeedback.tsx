"use client";

import { useState, useEffect } from "react";

const preference = "ng.haptics";
const patterns = { tap: 9, select: 16, edge: [22, 32, 14] };
let enabled = true, last = -Infinity;
const coarse = "(any-pointer: coarse)";
const reduce = "(prefers-reduced-motion: reduce)";

function supported() {
  return typeof navigator.vibrate === "function" && matchMedia(coarse).matches && !matchMedia(reduce).matches;
}
export function pulse(kind: keyof typeof patterns) {
  const now = performance.now();
  if (!enabled || document.hidden || now - last < 70 || !supported()) return;
  try {
    if (navigator.vibrate(patterns[kind])) last = now;
  } catch { /* Device policy may disallow vibration. */ }
}
function stop() {
  if (performance.now() - last < 160) {
    last = -Infinity;
    try { navigator.vibrate(0); } catch { /* Already stopped. */ }
  }
}

export function TouchSetting() {
  const [visible, show] = useState(false);
  const [checked, check] = useState(true);
  useEffect(() => {
    try { enabled = localStorage.getItem(preference) !== "off"; } catch { /* Session only. */ }
    check(enabled);
    const sync = () => {
      show(supported());
      if (document.hidden || !supported()) stop();
    };
    const queries = [matchMedia(coarse), matchMedia(reduce)];
    sync();
    queries.forEach(query => query.addEventListener("change", sync));
    document.addEventListener("visibilitychange", sync);
    return () => {
      queries.forEach(query => query.removeEventListener("change", sync));
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  if (!visible) return null;
  return <label className="touch-setting">
    <input type="checkbox" checked={checked} onChange={(event) => {
      enabled = event.target.checked;
      check(enabled);
      try { localStorage.setItem(preference, enabled ? "on" : "off"); } catch { /* Session only. */ }
      if (enabled) pulse("select"); else stop();
    }} />
    Touch vibration
  </label>;
}

export function onControlTouch(event: React.PointerEvent) {
  if (event.pointerType === "touch" && (event.target as Element).closest("button:enabled, a[href]")) pulse("tap");
}
