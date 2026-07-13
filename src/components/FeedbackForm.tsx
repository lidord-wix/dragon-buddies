import { useState } from "react";
import { EMAIL_RE, readErrorCode, submitWixForm } from "../utils/form-submit";

// Field `target` keys must match the "Feedback" form seeded by
// scripts/seed-forms.mjs: rating, message, email.
interface FeedbackFormProps {
  formId: string;
}

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success" }
  | { kind: "error"; message: string };

// value is submitted as "<n> – <label>" so the dashboard reads clearly.
const RATINGS = [
  { value: 5, emoji: "🐉", label: "Absolutely magical" },
  { value: 4, emoji: "😄", label: "Really good" },
  { value: 3, emoji: "🙂", label: "It was okay" },
  { value: 2, emoji: "😕", label: "Could be better" },
  { value: 1, emoji: "😢", label: "Not great" },
];

export default function FeedbackForm({ formId }: FeedbackFormProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const submitting = status.kind === "submitting";

  function clearError() {
    if (status.kind === "error") setStatus({ kind: "idle" });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    if (rating === null) {
      setStatus({ kind: "error", message: "Please pick a sparkle rating!" });
      return;
    }
    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      setStatus({ kind: "error", message: "Tell us a little about it!" });
      return;
    }
    const trimmedEmail = email.trim();
    if (trimmedEmail && !EMAIL_RE.test(trimmedEmail)) {
      setStatus({ kind: "error", message: "That email looks a little off." });
      return;
    }

    const chosen = RATINGS.find((r) => r.value === rating)!;

    setStatus({ kind: "submitting" });
    try {
      await submitWixForm(formId, {
        rating: `${chosen.value} – ${chosen.label}`,
        message: trimmedMessage,
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
      });
      setStatus({ kind: "success" });
    } catch (err) {
      const code = readErrorCode(err);
      if (code === "INVALID_CAPTCHA") {
        setStatus({
          kind: "error",
          message: "We couldn't verify you're human. Please try again.",
        });
        return;
      }
      console.error("[feedback] submit failed:", err);
      setStatus({
        kind: "error",
        message: "Oops, something went wobbly. Please try again.",
      });
    }
  }

  if (status.kind === "success") {
    return (
      <div className="wix-form-success" role="status" aria-live="polite">
        <p className="wix-form-success-headline">Thank you! 💛</p>
        <p className="wix-form-success-detail">
          Your feedback helps our baby dragons grow up even friendlier. We
          treasure every note!
        </p>
      </div>
    );
  }

  return (
    <form className="wix-form" onSubmit={handleSubmit} noValidate>
      <div className="wix-form-field">
        <span className="wix-form-label">
          How magical was your experience?
          <span className="wix-form-req" aria-hidden="true"> *</span>
        </span>
        <div className="feedback-ratings" role="radiogroup" aria-label="Rating">
          {RATINGS.map((r) => (
            <button
              type="button"
              key={r.value}
              className={`feedback-rating${rating === r.value ? " is-selected" : ""}`}
              role="radio"
              aria-checked={rating === r.value}
              aria-label={`${r.value} out of 5 — ${r.label}`}
              title={r.label}
              onClick={() => {
                setRating(r.value);
                clearError();
              }}
              disabled={submitting}
            >
              <span className="feedback-rating-emoji" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="feedback-rating-text">{r.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="wix-form-field">
        <label className="wix-form-label" htmlFor="feedback-message">
          Your feedback<span className="wix-form-req" aria-hidden="true"> *</span>
        </label>
        <textarea
          id="feedback-message"
          required
          rows={5}
          placeholder="What did you love? What could we improve?"
          className="wix-form-input wix-form-textarea"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            clearError();
          }}
          disabled={submitting}
        />
      </div>

      <div className="wix-form-field">
        <label className="wix-form-label" htmlFor="feedback-email">
          Email <span className="wix-form-optional">(optional)</span>
        </label>
        <input
          id="feedback-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com — if you'd like a reply"
          className="wix-form-input"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearError();
          }}
          disabled={submitting}
        />
      </div>

      {status.kind === "error" && (
        <p className="wix-form-error" role="alert">
          {status.message}
        </p>
      )}

      <button type="submit" className="wix-form-submit" disabled={submitting}>
        {submitting ? "Sending…" : "Share feedback"}
      </button>
    </form>
  );
}
