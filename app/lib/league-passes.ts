// League season passes: the tiers, their App Store product IDs, and the season calendar.
// Pure data and helpers, used by both the app screens and the server.
//
// A pass is a one-time (consumable) purchase that covers one league for one season. Upgrading a
// league mid-season buys an "upgrade" product priced at the difference between the two tiers.
// The App Store Connect products must use exactly these IDs.

export type LeagueTier = 10 | 20 | 30 | 50 | 100;

export const LEAGUE_TIERS: { tier: LeagueTier; plan: string; label: string; priceUsd: number }[] = [
  { tier: 10, plan: 'ten', label: 'Up to 10 members', priceUsd: 9.99 },
  { tier: 20, plan: 'twenty', label: 'Up to 20 members', priceUsd: 24.99 },
  { tier: 30, plan: 'thirty', label: 'Up to 30 members', priceUsd: 44.99 },
  { tier: 50, plan: 'large', label: 'Up to 50 members', priceUsd: 79.99 },
  { tier: 100, plan: 'xl', label: 'Up to 100 members', priceUsd: 99.99 },
];

// The sizes sold before December 2026 (6, 12 and 25 members), no longer offered. Leagues on them
// were moved up to the next new size for free (see db-schema.ts), and a pass bought at one of them
// but not yet used gives that new size. Their prices still count when paying a pass back.
const LEGACY_TIERS: { tier: number; becomes: LeagueTier; priceUsd: number }[] = [
  { tier: 6, becomes: 10, priceUsd: 8.99 },
  { tier: 12, becomes: 20, priceUsd: 24.99 },
  { tier: 25, becomes: 30, priceUsd: 49.99 },
];

export function seasonPassProductId(tier: LeagueTier) {
  return `gmp.season.${tier}`;
}

export function upgradeProductId(from: LeagueTier, to: LeagueTier) {
  return `gmp.upgrade.${from}.${to}`;
}

export type ParsedPassProduct =
  | { kind: 'season'; tier: LeagueTier }
  | { kind: 'upgrade'; from: LeagueTier; to: LeagueTier };

// The size a product id's number gives today (a legacy size gives its replacement).
function asTier(value: string | undefined): LeagueTier | null {
  const tier = Number(value);
  if (LEAGUE_TIERS.some((item) => item.tier === tier)) return tier as LeagueTier;
  return LEGACY_TIERS.find((item) => item.tier === tier)?.becomes ?? null;
}

// The price a product id's number was sold at (legacy sizes keep their old price).
function priceAt(value: string | undefined): number | null {
  const tier = Number(value);
  return LEAGUE_TIERS.find((item) => item.tier === tier)?.priceUsd ?? LEGACY_TIERS.find((item) => item.tier === tier)?.priceUsd ?? null;
}

export function parsePassProduct(productId: string): ParsedPassProduct | null {
  const season = productId.match(/^gmp\.season\.(\d+)$/);
  if (season) {
    const tier = asTier(season[1]);
    return tier ? { kind: 'season', tier } : null;
  }
  const upgrade = productId.match(/^gmp\.upgrade\.(\d+)\.(\d+)$/);
  if (upgrade) {
    const from = asTier(upgrade[1]);
    const to = asTier(upgrade[2]);
    return from && to && to > from ? { kind: 'upgrade', from, to } : null;
  }
  return null;
}

export function tierInfo(tier: LeagueTier) {
  return LEAGUE_TIERS.find((item) => item.tier === tier)!;
}

// The tier a league is on, from its member limit (null for founder leagues, which have no cap).
export function tierForLimit(memberLimit: number | null): LeagueTier | null {
  return LEAGUE_TIERS.find((item) => item.tier === memberLimit)?.tier ?? null;
}

// Difference between two tiers, which is what an upgrade costs. App Store prices come from App
// Store Connect; these are the planned amounts, used as a fallback label.
export function upgradePriceUsd(from: LeagueTier, to: LeagueTier) {
  return Math.round((tierInfo(to).priceUsd - tierInfo(from).priceUsd) * 100) / 100;
}

// What a pass or upgrade cost, by product id (0 if it isn't one), at the price its size was sold
// at. Used to pay the commissioner back out of the tournament pots.
export function passPriceUsd(productId: string) {
  const season = productId.match(/^gmp\.season\.(\d+)$/);
  if (season) return priceAt(season[1]) ?? 0;
  const upgrade = productId.match(/^gmp\.upgrade\.(\d+)\.(\d+)$/);
  if (upgrade) {
    const from = priceAt(upgrade[1]);
    const to = priceAt(upgrade[2]);
    return from !== null && to !== null && to > from ? Math.round((to - from) * 100) / 100 : 0;
  }
  return 0;
}

// Every pass product, current and legacy (a legacy one bought but not yet used still counts).
const ALL_SIZES = [...LEAGUE_TIERS.map((item) => item.tier as number), ...LEGACY_TIERS.map((item) => item.tier)].sort((a, b) => a - b);
export const ALL_PASS_PRODUCT_IDS: string[] = [
  ...ALL_SIZES.map((tier) => `gmp.season.${tier}`),
  ...ALL_SIZES.flatMap((from) => ALL_SIZES.filter((to) => to > from).map((to) => `gmp.upgrade.${from}.${to}`)),
];

// A season covers The Players through The Open. From September on, passes are for next year's
// season (a pass bought in November 2026 covers the 2027 majors).
export function currentSeason(now = new Date()) {
  const year = now.getUTCFullYear();
  return now.getUTCMonth() >= 8 ? year + 1 : year;
}

// What a pass is being used for.
export type PassAction =
  | { type: 'create'; name: string; venmoEnabled?: boolean }
  | { type: 'upgrade'; leagueId: string }
  | { type: 'renew'; leagueId: string };
