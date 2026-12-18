import { Capacitor } from '@capacitor/core';
import { InAppReview } from '@capacitor-community/in-app-review';
import { isNativeApp } from './native-bridge';

// Apple's "Enjoying Golf Majors Pool?" star prompt, in the iPhone app only. Asked at a good moment:
// a member who played in a tournament looks at its final results. Each finished tournament asks at
// most once on this phone, and never within 60 days of the last ask. Apple also caps it (about 3 a
// year) and may show nothing at all; the app can't tell either way.
const LAST_KEY = 'gmp-review-last';
const MIN_GAP_MS = 60 * 24 * 60 * 60 * 1000;

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function maybeAskForReview(occasion: string) {
  if (!isNativeApp) return;
  // Older App Store builds don't have the review plugin yet: skip without using up the ask.
  if (!Capacitor.isPluginAvailable('InAppReview')) return;
  const store = storage();
  if (!store) return;
  const askedKey = `gmp-review-asked:${occasion}`;
  if (store.getItem(askedKey)) return;
  const last = Number(store.getItem(LAST_KEY) ?? 0);
  if (last && Date.now() - last < MIN_GAP_MS) return;
  store.setItem(askedKey, '1');
  store.setItem(LAST_KEY, String(Date.now()));
  void InAppReview.requestReview().catch(() => {});
}
