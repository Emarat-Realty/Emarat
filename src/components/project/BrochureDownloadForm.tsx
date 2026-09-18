"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import CircleButton from "@/components/CircleButton";
import Honeypot from "@/components/Honeypot";
import { HONEYPOT_FIELD, TIMESTAMP_FIELD } from "@/lib/antiSpam";

interface Props {
  projectTitle: string;
  brochureUrl: string;
  /** Button label — defaults to "Download Brochure" */
  label?: string;
}

/**
 * Gated brochure download: clicking the button opens a modal form. The PDF
 * only downloads once the form is submitted successfully — there is no
 * direct link to the file anywhere else in the DOM.
 */
export default function BrochureDownloadForm({
  projectTitle,
  brochureUrl,
  label = "Download Brochure",
}: Props) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Portal target must only be touched after mount (no document on the server).
  useEffect(() => setMounted(true), []);

  // Lock page scroll while the modal is open, and restore it on close/unmount.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  function handleClose() {
    setOpen(false);
    setTimeout(() => {
      setError(false);
      setDownloaded(false);
    }, 300);
  }

  function triggerDownload() {
    const a = document.createElement("a");
    a.href = brochureUrl;
    a.download = "";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setSubmitting(true);
    setError(false);
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formName: "brochure-download",
          fields: {
            Project: projectTitle,
            Name: data.get("name"),
            Phone: data.get("phone"),
            Email: data.get("email"),
            [HONEYPOT_FIELD]: data.get(HONEYPOT_FIELD),
            [TIMESTAMP_FIELD]: data.get(TIMESTAMP_FIELD),
          },
        }),
      });
      if (!res.ok) throw new Error("Request failed");
      form.reset();
      setDownloaded(true);
      triggerDownload();
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  }

  const modal = open && (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 pb-8 pt-36">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={handleClose}
        aria-hidden
      />
      <div className="relative z-10 w-full max-w-md rounded-lg bg-[#011f14] p-8 shadow-2xl">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute right-4 top-4 cursor-pointer text-white/60 transition-colors hover:text-white"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {downloaded ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#01472E]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-[#E2A724]">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="font-display text-2xl text-white">Your download has started.</h3>
            <p className="mt-3 text-sm text-white/70">
              If it didn&apos;t open automatically,{" "}
              <a href={brochureUrl} download className="text-[#E2A724] underline">
                click here
              </a>
              .
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 cursor-pointer text-xs uppercase tracking-[0.18em] text-[#E2A724] transition-colors hover:text-white"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-xs uppercase tracking-[0.22em] text-[#E2A724]">Emarat Realty</p>
              <h3 className="mt-2 font-display text-2xl text-white">Download the Brochure</h3>
              <p className="mt-2 text-sm text-white/60">
                Share your details and the {projectTitle} brochure will download right away.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <Honeypot />
              <div className="border-b border-white/15 pb-3">
                <input
                  type="text"
                  name="name"
                  placeholder="Your name"
                  required
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40"
                  aria-label="Name"
                />
              </div>
              <div className="border-b border-white/15 pb-3">
                <input
                  type="tel"
                  name="phone"
                  placeholder="+91 00000 00000"
                  required
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40"
                  aria-label="Phone"
                />
              </div>
              <div className="border-b border-white/15 pb-3">
                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  required
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40"
                  aria-label="Email"
                />
              </div>

              <div className="mt-2 flex flex-col items-start gap-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#E2A724]"
                  />
                  <span className="text-[12px] leading-relaxed text-white/50">
                    By proceeding, you agree to our Privacy Policy and consent to receive updates via Email, SMS and WhatsApp.
                  </span>
                </label>
                {error && (
                  <p className="text-[12px] text-red-400">Something went wrong — please try again.</p>
                )}
                <CircleButton type="submit" variant="filled" size="sm" disabled={submitting}>
                  {submitting ? "Submitting…" : "Submit & Download"}
                </CircleButton>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      <CircleButton type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        {label}
      </CircleButton>

      {mounted && modal && createPortal(modal, document.body)}
    </>
  );
}
