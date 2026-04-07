export type FletsProvider = "ntt_east" | "ntt_west";

export const FLETS_EAST_URL = "https://flets.com/app_new/cao/";
export const FLETS_WEST_URL = "https://flets-w.com/cart/index.php";

export function resolveProvider(postalCode: string): FletsProvider {
  const p = postalCode.replace(/\D/g, "");
  const d2 = parseInt(p.slice(0, 2), 10);
  const d1 = parseInt(p.slice(0, 1), 10);

  if ([0, 1, 2, 3].includes(d1)) return "ntt_east";
  // 400-409: Yamanashi (East), 940-999: Niigata/Fukushima/Miyagi/Yamagata/Akita (East)
  if (d2 === 40 || d2 >= 94) return "ntt_east";
  return "ntt_west";
}

export function getUpstreamUrl(postalCode: string): string {
  return resolveProvider(postalCode) === "ntt_east" ? FLETS_EAST_URL : FLETS_WEST_URL;
}
