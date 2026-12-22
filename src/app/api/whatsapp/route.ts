import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, after } from "next/server";
import { parseInboundMessages } from "@/lib/gupshupInbound";
import { SellDoBusyError, createSellDoLead, retrySellDoLead } from "@/lib/selldo";

// Gupshup calls this for every WhatsApp message customers send us, and each one
// is saved to Sell.do. The webhook in Gupshup must send the shared secret in
// this header; it has to match GUPSHUP_WEBHOOK_SECRET.
const SECRET_HEADER = "x-webhook-secret";

// Leaves room for the background retries (up to about 32s of waiting plus requests).
export const maxDuration = 60;

const sha256 = (value: string) => createHash("sha256").update(value).digest();

export async function POST(req: NextRequest) {
  const secret = process.env.GUPSHUP_WEBHOOK_SECRET;
  if (!secret) {
    console.error("GUPSHUP_WEBHOOK_SECRET is not set; rejecting WhatsApp webhook");
    return new Response(null, { status: 503 });
  }
  if (!timingSafeEqual(sha256(req.headers.get(SECRET_HEADER) ?? ""), sha256(secret))) {
    return new Response(null, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    // Connectivity checks can have an empty body.
    return new Response(null, { status: 200 });
  }

  const leads = parseInboundMessages(payload).map((message) => ({
    name: message.name,
    phone: message.phone,
    note: `WhatsApp message: ${message.text}`,
    campaignSrd: process.env.SELLDO_WHATSAPP_SRD,
  }));
  const results = await Promise.allSettled(leads.map((lead) => createSellDoLead(lead)));

  let failed = false;
  const busy: typeof leads = [];
  results.forEach((result, i) => {
    if (result.status === "rejected" && result.reason instanceof SellDoBusyError) {
      busy.push(leads[i]);
      return;
    }
    if (result.status === "rejected") console.error("Failed to push WhatsApp lead to Sell.do", result.reason);
    if (result.status === "rejected" || !result.value) failed = true;
  });

  // Gupshup retries on anything other than 2xx, so a Sell.do outage doesn't lose the lead.
  if (failed) return new Response(null, { status: 502 });

  // Gupshup's own retries come within a second, too soon for a busy Sell.do,
  // so those messages are retried here after answering.
  if (busy.length > 0) {
    after(async () => {
      const retried = await Promise.allSettled(busy.map((lead) => retrySellDoLead(lead)));
      retried.forEach((result, i) => {
        const who = `number ending ${busy[i].phone.slice(-4)}`;
        if (result.status === "rejected") {
          console.error(`Gave up on WhatsApp message for Sell.do, ${who}`, result.reason);
        } else {
          console.log(`WhatsApp message saved to Sell.do on retry, ${who}`);
        }
      });
    });
  }

  return new Response(null, { status: 200 });
}
