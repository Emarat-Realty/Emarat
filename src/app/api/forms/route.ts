import { NextRequest, NextResponse } from "next/server";
import { checkBotId } from "botid/server";
import { sendFormSubmissionEmail, sendUserConfirmationEmail } from "@/lib/email";
import { HONEYPOT_FIELD, TIMESTAMP_FIELD, isSpamSubmission, isRateLimited } from "@/lib/antiSpam";
import { sanityFetch } from "@/sanity/lib/live";
import { SITE_SETTINGS_QUERY } from "@/sanity/lib/queries";
import type { EmailNotificationsSettings } from "@/lib/email";
import { pushLeadToSellDo } from "@/lib/selldo";

const FORM_TITLES: Record<string, string> = {
  contact: "New contact enquiry",
  "project-enquiry": "New project enquiry",
  "callback-request": "New callback request",
  "home-callback": "New homepage callback request",
  "upcoming-project-interest": "New upcoming project interest",
  "newsletter-signup": "New newsletter signup",
  "brochure-download": "New brochure download request",
};

export async function POST(req: NextRequest) {
  const botVerification = await checkBotId();
  if (botVerification.isBot) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { formName, fields } = body as { formName?: unknown; fields?: unknown };

  if (typeof formName !== "string" || !FORM_TITLES[formName] || typeof fields !== "object" || fields === null) {
    return NextResponse.json({ error: "Invalid form submission" }, { status: 400 });
  }

  const rawFields = fields as Record<string, unknown>;

  if (isSpamSubmission(rawFields[HONEYPOT_FIELD], rawFields[TIMESTAMP_FIELD])) {
    // Pretend success so bots get no signal that they were caught.
    return NextResponse.json({ ok: true });
  }

  if (isRateLimited(req)) {
    return NextResponse.json({ error: "Too many submissions — please try again later" }, { status: 429 });
  }

  const cleanFields: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawFields)) {
    if (key === HONEYPOT_FIELD || key === TIMESTAMP_FIELD) continue;
    if (typeof value === "string") cleanFields[key] = value.slice(0, 5000);
  }

  if (Object.keys(cleanFields).length === 0) {
    return NextResponse.json({ error: "Invalid form submission" }, { status: 400 });
  }

  // The lead is saved if EITHER Sell.do or the team email succeeds; the visitor
  // only sees an error when both fail, so one broken channel never loses a lead.
  let savedToCrm = false;
  try {
    savedToCrm = await pushLeadToSellDo(formName, FORM_TITLES[formName], cleanFields);
  } catch (err) {
    console.error("Failed to push lead to Sell.do", err);
  }

  let emailed = false;
  try {
    await sendFormSubmissionEmail({
      subject: `${FORM_TITLES[formName]} — Emarat Realty`,
      fields: cleanFields,
    });
    emailed = true;
  } catch (err) {
    console.error("Failed to send form submission email", err);
  }

  if (!savedToCrm && !emailed) {
    return NextResponse.json({ error: "Failed to send" }, { status: 502 });
  }

  const submitterEmail = cleanFields.Email || cleanFields.email;
  if (submitterEmail) {
    try {
      const { data } = await sanityFetch({ query: SITE_SETTINGS_QUERY });
      const settings = data as { emailNotifications?: EmailNotificationsSettings | null } | null;
      if (settings?.emailNotifications?.enabled !== false) {
        await sendUserConfirmationEmail({
          to: submitterEmail,
          template: settings?.emailNotifications || {},
        });
      }
    } catch (err) {
      console.error("Failed to send user confirmation email", err);
    }
  }

  return NextResponse.json({ ok: true });
}
