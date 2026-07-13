// SSR-only resolver for the Wix Forms this site submits to. Forms live in the
// Wix Forms app (namespace `wix.form_app.form`) and are provisioned by
// scripts/seed-forms.mjs. We resolve a form's ID by its NAME at request time
// (rather than hardcoding IDs) so re-seeding never requires a code change — the
// only contract is the form names + field `target` keys, which the seed script
// and the React islands agree on.
//
// Uses `auth.elevate(httpClient.fetchWithAuth)` — the same elevated-REST pattern
// as src/utils/back-in-stock.ts — because the query needs owner scope and the
// forms schema service lives at /form-schema-service (the public /forms/v4/...
// path 404s). Returns null on any failure so pages degrade gracefully to a
// "not available yet" state instead of throwing mid-stream.

import { auth, httpClient } from "@wix/essentials";

export const WIX_FORMS_NAMESPACE = "wix.form_app.form";

const QUERY_URL =
  "https://www.wixapis.com/form-schema-service/v4/forms/query";

// Form names must match scripts/seed-forms.mjs exactly.
export const CONTACT_FORM_NAME = "Contact Us";
export const FEEDBACK_FORM_NAME = "Feedback";

// Cache the whole namespace query once per server lifetime — both pages share it.
let cached: Promise<Map<string, string>> | null = null;

async function loadForms(): Promise<Map<string, string>> {
  const elevated = auth.elevate(httpClient.fetchWithAuth);
  const res = await elevated(QUERY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: {
        filter: { namespace: WIX_FORMS_NAMESPACE },
        paging: { limit: 100 },
      },
    }),
  });
  if (!res.ok) throw new Error(`forms query failed: HTTP ${res.status}`);
  const data = await res.json();
  const byName = new Map<string, string>();
  for (const form of data?.forms ?? []) {
    if (form?.name && form?.id) byName.set(form.name, form.id);
  }
  return byName;
}

function allForms(): Promise<Map<string, string>> {
  if (!cached) {
    cached = loadForms().catch((err) => {
      console.error("[wix-forms] query failed:", err);
      // Reset so a transient failure can be retried on the next request.
      cached = null;
      return new Map<string, string>();
    });
  }
  return cached;
}

/** Resolve a Wix Form's ID by its name, or null if it isn't provisioned yet. */
export async function getFormId(name: string): Promise<string | null> {
  const forms = await allForms();
  return forms.get(name) ?? null;
}
