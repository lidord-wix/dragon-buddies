// Wix Members — logged-in member identity for the storefront.
//
// Auth itself is owned by the @wix/astro integration, which auto-injects the
// OAuth routes /api/auth/{login,callback,logout,logout-callback} and stores the
// member session in the `wixSession` cookie. Pages/components never touch the
// OAuth handshake — they just ask the two questions below:
//   1. isLoggedIn()      — cheap, local, no network. Safe to call on every page
//                          (the nav does). Reads the contextual token role.
//   2. getCurrentMember()— one member-scoped network call for the full profile.
//
// getCurrentMember runs with the visitor's OWN member token (not elevated), so
// it only ever returns the caller's own data — the SDK enforces that.

import { auth } from "@wix/essentials";
import { members } from "@wix/members";

export interface MemberProfile {
  id: string;
  /** Best available display name: full name → nickname → email local-part. */
  displayName: string;
  email?: string;
  photoUrl?: string;
  /** ISO date the member joined, if known. */
  memberSince?: string;
}

// Local, synchronous login check — decodes the contextual token role, no fetch.
// getTokenInfo() would round-trip to Wix on every render; loggedIn() must not.
export function isLoggedIn(): boolean {
  try {
    const strategy = auth.getContextualAuth() as unknown as {
      loggedIn?: () => boolean;
    };
    return typeof strategy.loggedIn === "function" ? strategy.loggedIn() : false;
  } catch {
    return false;
  }
}

function toProfile(member: any): MemberProfile | null {
  const id = member?._id ?? member?.id;
  if (!id) return null;

  const first = member?.contact?.firstName?.trim();
  const last = member?.contact?.lastName?.trim();
  const fullName = [first, last].filter(Boolean).join(" ");
  const nickname = member?.profile?.nickname?.trim();
  const email = member?.loginEmail ?? undefined;
  const displayName =
    fullName || nickname || (email ? email.split("@")[0] : "") || "Dragon Keeper";

  const created = member?._createdDate ?? member?.createdDate;
  const memberSince =
    created instanceof Date
      ? created.toISOString()
      : typeof created === "string"
        ? created
        : undefined;

  return {
    id,
    displayName,
    email,
    photoUrl: member?.profile?.photo?.url ?? undefined,
    memberSince,
  };
}

// Full profile for the currently logged-in member, or null when signed out or
// on any failure — callers render a signed-out state instead of throwing (an
// unguarded throw truncates Astro's SSR response stream mid-body).
export async function getCurrentMember(): Promise<MemberProfile | null> {
  if (!isLoggedIn()) return null;
  try {
    const { member } = await members.getCurrentMember({ fieldsets: ["FULL"] });
    return toProfile(member);
  } catch (err) {
    console.error("[member] getCurrentMember failed:", err);
    return null;
  }
}
