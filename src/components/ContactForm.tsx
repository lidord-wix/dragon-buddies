import { useState } from "react";
import { EMAIL_RE, readErrorCode, submitWixForm } from "../utils/form-submit";

// Field `target` keys must match the "Contact Us" form seeded by
// scripts/seed-forms.mjs: first_name, email, subject, message.
interface ContactFormProps {
  formId: string;
}

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success" }
  | { kind: "error"; message: string };

interface Fields {
  first_name: string;
  email: string;
  subject: string;
  message: string;
}

const EMPTY: Fields = { first_name: "", email: "", subject: "", message: "" };

export default function ContactForm({ formId }: ContactFormProps) {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const submitting = status.kind === "submitting";

  function update<K extends keyof Fields>(key: K, value: string) {
    setFields((f) => ({ ...f, [key]: value }));
    if (status.kind === "error") setStatus({ kind: "idle" });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    const first_name = fields.first_name.trim();
    const email = fields.email.trim();
    const message = fields.message.trim();

    if (!first_name) {
      setStatus({ kind: "error", message: "Please pop in your name." });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setStatus({ kind: "error", message: "Please pop in a valid email." });
      return;
    }
    if (!message) {
      setStatus({ kind: "error", message: "Don't forget your message!" });
      return;
    }

    setStatus({ kind: "submitting" });
    try {
      await submitWixForm(formId, {
        first_name,
        email,
        subject: fields.subject.trim(),
        message,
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
      console.error("[contact] submit failed:", err);
      setStatus({
        kind: "error",
        message: "Oops, something went wobbly. Please try again.",
      });
    }
  }

  if (status.kind === "success") {
    return (
      <div className="wix-form-success" role="status" aria-live="polite">
        <p className="wix-form-success-headline">Message sent! 🐉✨</p>
        <p className="wix-form-success-detail">
          Thank you, {fields.first_name.trim() || "friend"}! Our dragon keepers
          will flutter back to <strong>{fields.email.trim()}</strong> as soon as
          they can.
        </p>
      </div>
    );
  }

  return (
    <form className="wix-form" onSubmit={handleSubmit} noValidate>
      <div className="wix-form-field">
        <label className="wix-form-label" htmlFor="contact-name">
          Your name<span className="wix-form-req" aria-hidden="true"> *</span>
        </label>
        <input
          id="contact-name"
          type="text"
          autoComplete="name"
          required
          placeholder="Dragon keeper's name"
          className="wix-form-input"
          value={fields.first_name}
          onChange={(e) => update("first_name", e.target.value)}
          disabled={submitting}
        />
      </div>

      <div className="wix-form-field">
        <label className="wix-form-label" htmlFor="contact-email">
          Email<span className="wix-form-req" aria-hidden="true"> *</span>
        </label>
        <input
          id="contact-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className="wix-form-input"
          value={fields.email}
          onChange={(e) => update("email", e.target.value)}
          disabled={submitting}
        />
      </div>

      <div className="wix-form-field">
        <label className="wix-form-label" htmlFor="contact-subject">
          Subject
        </label>
        <input
          id="contact-subject"
          type="text"
          placeholder="What's this about?"
          className="wix-form-input"
          value={fields.subject}
          onChange={(e) => update("subject", e.target.value)}
          disabled={submitting}
        />
      </div>

      <div className="wix-form-field">
        <label className="wix-form-label" htmlFor="contact-message">
          Message<span className="wix-form-req" aria-hidden="true"> *</span>
        </label>
        <textarea
          id="contact-message"
          required
          rows={5}
          placeholder="Tell us everything ✨"
          className="wix-form-input wix-form-textarea"
          value={fields.message}
          onChange={(e) => update("message", e.target.value)}
          disabled={submitting}
        />
      </div>

      {status.kind === "error" && (
        <p className="wix-form-error" role="alert">
          {status.message}
        </p>
      )}

      <button
        type="submit"
        className="wix-form-submit"
        disabled={submitting}
      >
        {submitting ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
