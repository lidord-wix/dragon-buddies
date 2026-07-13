// Seed the two Wix Forms this site relies on: "Contact Us" and "Feedback".
//
// Idempotent + self-healing: safe to re-run. A form is recreated only if it is
// missing or "unhealthy" (its fields carry no validation/type, which makes the
// Wix submission schema reject every key). Healthy forms are left untouched.
// The pages resolve forms at request time by name (see src/utils/forms.ts), so
// re-seeding never requires code changes — only that these names + field
// targets stay stable.
//
// IMPLEMENTATION NOTE — why the legacy `fields` shape (not the SDK `formFields`):
// The @wix/forms createForm SDK / newer `formFields` structure round-trips into
// storage as type-less fields (target + view, but no `validation`). Without a
// per-field `validation` block the generated submission schema has zero
// properties, so createSubmission fails with "must NOT have additional
// properties" for every key. Authoring fields directly in the legacy wire shape
// — `{ id, target, validation:{ required, string:{...} }, view:{ label } }` —
// stores the type and produces a working submission schema. Verified end-to-end.
//
// Auth is a site-scoped access token, injected via the Authorization header.
// Never write the token to disk — pass it through the environment:
//
//   siteId=68d385dc-b4a2-499a-a131-afc253aa16a9 \
//   WIX_FORMS_TOKEN="$(npx @wix/cli@latest token --site "$siteId")" \
//   node scripts/seed-forms.mjs
//
// Requires the Wix Forms app to be installed on the site.

import { randomUUID } from "node:crypto";

const TOKEN = process.env.WIX_FORMS_TOKEN;
if (!TOKEN) {
  console.error(
    "Missing WIX_FORMS_TOKEN. Run with:\n" +
      '  WIX_FORMS_TOKEN="$(npx @wix/cli@latest token --site "$siteId")" node scripts/seed-forms.mjs',
  );
  process.exit(1);
}

const NAMESPACE = "wix.form_app.form";
const BASE = "https://www.wixapis.com/form-schema-service/v4/forms";

// A legacy-shape string input field. `target` becomes the submission key.
function field({ target, label, placeholder, required = false, format }) {
  return {
    id: randomUUID(),
    target,
    validation: { required, string: format ? { format } : {} },
    view: { label, ...(placeholder ? { placeholder } : {}), hideLabel: false },
  };
}

// Stack the fields full-width in a single step (Wix drops any field that is not
// placed in a step layout).
function form({ name, fields }) {
  return {
    name,
    namespace: NAMESPACE,
    fields,
    steps: [
      {
        id: randomUUID(),
        layout: {
          large: {
            columns: 12,
            rowHeight: 60,
            items: fields.map((f, i) => ({
              fieldId: f.id,
              row: i,
              column: 0,
              width: 12,
              height: 1,
            })),
          },
        },
      },
    ],
  };
}

const FORMS = [
  form({
    name: "Contact Us",
    fields: [
      field({ target: "first_name", label: "Your name", placeholder: "Dragon keeper's name", required: true }),
      field({ target: "email", label: "Email", placeholder: "you@example.com", required: true, format: "EMAIL" }),
      field({ target: "subject", label: "Subject", placeholder: "What's this about?" }),
      field({ target: "message", label: "Message", placeholder: "Tell us everything ✨", required: true }),
    ],
  }),
  form({
    name: "Feedback",
    fields: [
      field({ target: "rating", label: "How magical was your experience?", required: true }),
      field({ target: "message", label: "Your feedback", placeholder: "What did you love? What could we improve?", required: true }),
      field({ target: "email", label: "Email (optional)", placeholder: "you@example.com — if you'd like a reply", format: "EMAIL" }),
    ],
  }),
];

async function api(path, method, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: TOKEN, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { _raw: text.slice(0, 600) };
  }
  return { ok: res.ok, status: res.status, json };
}

async function listForms() {
  const { ok, status, json } = await api("/query", "POST", {
    query: { filter: { namespace: NAMESPACE }, paging: { limit: 100 } },
  });
  if (!ok) throw new Error(`query forms failed (${status}): ${JSON.stringify(json)}`);
  return json.forms || [];
}

// A form is submittable only if every field carries a validation/type block.
function isHealthy(f) {
  const fields = f.fields || [];
  return fields.length > 0 && fields.every((fl) => fl.validation && typeof fl.validation === "object");
}

async function main() {
  const existing = await listForms();
  console.log(`Existing forms in ${NAMESPACE}: ${existing.length ? existing.map((f) => `${f.name}${isHealthy(f) ? "" : " (unhealthy)"}`).join(", ") : "(none)"}`);

  const summary = [];
  for (const def of FORMS) {
    const matches = existing.filter((f) => f.name === def.name);
    const healthy = matches.find(isHealthy);
    if (healthy) {
      console.log(`✓ "${def.name}" already healthy — id ${healthy.id} (skipping)`);
      summary.push({ name: def.name, id: healthy.id, created: false });
      continue;
    }
    // Remove any stale/broken duplicates before recreating.
    for (const m of matches) {
      const { status } = await api(`/${m.id}`, "DELETE");
      console.log(`  · deleted unhealthy "${m.name}" ${m.id} (HTTP ${status})`);
    }
    const { ok, status, json } = await api("", "POST", { form: def });
    if (!ok) {
      console.error(`✗ Failed to create "${def.name}" (${status}):`);
      console.error(JSON.stringify(json, null, 2));
      process.exitCode = 1;
      continue;
    }
    const created = json.form || json;
    const targets = (created.fields || []).map((f) => f.target);
    console.log(`✓ Created "${def.name}" — id ${created.id} | fields: ${targets.join(", ")}`);
    summary.push({ name: def.name, id: created.id, created: true });
  }

  console.log("\n=== Summary ===");
  for (const s of summary) console.log(`${s.created ? "created" : "healthy"}  ${s.name}  ->  ${s.id}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
