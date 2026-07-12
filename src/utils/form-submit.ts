// Client-side helper shared by the Contact + Feedback islands. Submits straight
// to the Wix Forms SDK from the browser with visitor scope — the same approach
// as BackInStockForm's @wix/ecom call, which sidesteps the 403 the
// cloud-provider-fetch-adapter returns on app-defined POST routes.
//
// Note: Wix's createSubmission does NOT enforce field `required` server-side, so
// each form validates its own required fields before calling this.

import { submissions } from "@wix/forms";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Submit a value map (keyed by each field's `target`) to a Wix Form. */
export async function submitWixForm(
  formId: string,
  values: Record<string, string>,
): Promise<void> {
  await submissions.createSubmission({ formId, submissions: values });
}

/** Pull the Wix application error code out of an SDK error, if present. */
export function readErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== "object") return undefined;
  const e = err as Record<string, any>;
  return (
    e?.details?.applicationError?.code ??
    e?.details?.validationError?.fieldViolations?.[0]?.ruleName ??
    e?.details?.code ??
    e?.applicationError?.code ??
    undefined
  );
}
