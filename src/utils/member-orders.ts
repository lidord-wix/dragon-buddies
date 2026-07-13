// A member's own orders + the dragons they own, for the /account area.
//
// WHY ELEVATED: the eCom Orders API is store-admin scoped — a plain member
// token gets PERMISSION_DENIED from searchOrders. So we run the search with
// app permissions via auth.elevate() (backend-only, same pattern as the CMS
// queries in about.astro / faq.astro) and HARD-FILTER by buyerInfo.memberId.
// The memberId always comes from the server-verified session (never the
// client), so a member can only ever pull their own orders. Do not expose an
// endpoint that takes memberId from the request.

import { auth } from "@wix/essentials";
import { orders } from "@wix/ecom";
import { productsV3 } from "@wix/stores";
import { resolveWixImageUrl } from "./wix-image";

export interface MemberOrderLineItem {
  name: string;
  imageUrl: string | null;
  quantity: number;
  /** Wix Stores catalog product id — matches productsV3 `_id` in this store. */
  productId?: string;
}

export interface MemberOrder {
  id: string;
  number: string;
  createdDate?: string;
  total?: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  orderStatus: string;
  lineItems: MemberOrderLineItem[];
}

// A kid-friendly "where's my dragon" tracker. Four hatching stages, plus a
// cancelled short-circuit. `stepIndex` is the highest reached stage (0-based).
export interface OrderJourney {
  emoji: string;
  headline: string;
  cancelled: boolean;
  steps: { label: string; reached: boolean; current: boolean }[];
}

const JOURNEY_STEPS = ["Placed", "Confirmed", "Getting ready", "On its way"] as const;

export function orderJourney(order: MemberOrder): OrderJourney {
  if (order.orderStatus === "CANCELED") {
    return {
      emoji: "💤",
      headline: "This adoption was cancelled",
      cancelled: true,
      steps: JOURNEY_STEPS.map((label) => ({ label, reached: false, current: false })),
    };
  }

  const paid = order.paymentStatus === "PAID" || order.orderStatus === "APPROVED";
  const shipped =
    order.fulfillmentStatus === "FULFILLED" ||
    order.fulfillmentStatus === "PARTIALLY_FULFILLED";

  // Reached stage: Placed(0) always; Confirmed(1) once paid/approved;
  // Getting ready(2) while paid but not shipped; On its way(3) once shipped.
  let stepIndex = 0;
  if (paid) stepIndex = shipped ? 3 : 2;
  else stepIndex = 0;

  const headlines = [
    "Waiting for the nest to confirm",
    "", // (unused — 1 collapses into 2 below)
    "Your buddy is getting ready to hatch",
    "Your buddy is on its way! 🐉",
  ];
  const emojis = ["⏳", "🥚", "🥚", "📦"];

  return {
    emoji: emojis[stepIndex],
    headline: headlines[stepIndex] || "Your buddy is getting ready to hatch",
    cancelled: false,
    steps: JOURNEY_STEPS.map((label, i) => ({
      label,
      reached: i <= stepIndex,
      current: i === stepIndex,
    })),
  };
}

function toMemberOrder(order: any): MemberOrder {
  const created = order?._createdDate ?? order?.createdDate;
  const createdDate =
    created instanceof Date
      ? created.toISOString()
      : typeof created === "string"
        ? created
        : undefined;

  const lineItems: MemberOrderLineItem[] = (order?.lineItems ?? []).map((li: any) => ({
    name: li?.productName?.original ?? li?.productName?.translated ?? "Baby dragon",
    imageUrl: resolveWixImageUrl(li?.image, 200, 200),
    quantity: typeof li?.quantity === "number" ? li.quantity : 1,
    productId: li?.catalogReference?.catalogItemId ?? undefined,
  }));

  return {
    id: order?._id ?? order?.id ?? "",
    number: order?.number ?? "",
    createdDate,
    total: order?.priceSummary?.total?.formattedAmount ?? undefined,
    paymentStatus: order?.paymentStatus ?? "UNSPECIFIED",
    fulfillmentStatus: order?.fulfillmentStatus ?? "NOT_FULFILLED",
    orderStatus: order?.status ?? "INITIALIZED",
    lineItems,
  };
}

// Newest-first orders for one member. Returns [] on any failure so /account
// still renders. `limit` caps at Wix's 100/page — one page is plenty here.
export async function listMemberOrders(
  memberId: string,
  limit = 50,
): Promise<MemberOrder[]> {
  if (!memberId) return [];
  try {
    const search = auth.elevate(orders.searchOrders);
    const res = await search({
      filter: { "buyerInfo.memberId": memberId },
      sort: [{ fieldName: "createdDate", order: "DESC" }],
      cursorPaging: { limit: Math.min(limit, 100) },
    });
    return (res.orders ?? []).map(toMemberOrder);
  } catch (err) {
    console.error("[member-orders] searchOrders failed:", err);
    return [];
  }
}

// Distinct product ids the member has bought (across non-cancelled orders) —
// the raw material for "Dragons you own".
export function ownedProductIds(memberOrders: MemberOrder[]): string[] {
  const ids = new Set<string>();
  for (const order of memberOrders) {
    if (order.orderStatus === "CANCELED") continue;
    for (const li of order.lineItems) {
      if (li.productId) ids.add(li.productId);
    }
  }
  return [...ids];
}

// Hydrate owned product ids into live Wix Stores products (fresh name, image,
// slug, price) so "My Dragons" reuses the same ProductCard as the storefront.
// productsV3 is public-read — no elevation needed, matching the rest of the app.
export async function fetchProductsByIds(ids: string[]): Promise<any[]> {
  if (ids.length === 0) return [];
  try {
    const res = await productsV3
      .queryProducts({ fields: ["CURRENCY"] })
      .in("_id", ids)
      .limit(Math.min(ids.length, 100))
      .find();
    const items = (res.items ?? []).filter((p: any) => p?.ribbon?.name !== "Gift Card");
    // Preserve most-recently-purchased-first ordering from `ids`.
    const order = new Map(ids.map((id, i) => [id, i]));
    return items.sort(
      (a: any, b: any) => (order.get(a._id) ?? 0) - (order.get(b._id) ?? 0),
    );
  } catch (err) {
    console.error("[member-orders] fetchProductsByIds failed:", err);
    return [];
  }
}
