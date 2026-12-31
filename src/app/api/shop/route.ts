import { api } from "@/server/api";
import { ShopChange, type ShopRow, shopOf } from "@/product/store";
export const GET = api(({ ws }) => ({ shop: shopOf(ws.data) }));
/** What the firm pays and earns is for owners to set. */
export const PATCH = api(async ({ ws, body }) => {
  const v = await body(ShopChange), old = shopOf(ws.data), times = v.times && Object.fromEntries(Object.entries({ ...JSON.parse(old.times), ...v.times }).filter(([, x]) => x !== null));
  if ((v.overhead ?? old.overhead) + (v.margin ?? old.margin) >= 90) return Response.json({ error: "Overhead and margin together must be under 90 percent of the price." }, { status: 400 });
  const shop = ws.data.update<ShopRow>("shop", old.id, { ...v, ...(times && { times }) }), pick = (s: ShopRow) => Object.fromEntries(Object.keys(v).map(k => [k, s[k as keyof ShopRow]])); ws.record("shop.changed", null, pick(old), pick(shop)); return { shop };
}, { owner: true });
