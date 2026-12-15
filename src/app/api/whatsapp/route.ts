import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { parseInboundMessages } from "@/lib/gupshupInbound";
import { createSellDoLead } from "@/lib/selldo";

// Gupshup calls this for every WhatsApp message customers send us, and each one
// is saved to Sell.do. The webhook in Gupshup must send the shared secret in
// this header; it has to match GUPSHUP_WEBHOOK_SECRET.
const SECRET_HEADER = "x-webhook-secret";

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

  const results = await Promise.allSettled(
    parseInboundMessages(payload).map((message) =>
      createSellDoLead({
        name: message.name,
        phone: message.phone,
        note: `WhatsApp message: ${message.text}`,
        campaignSrd: process.env.SELLDO_WHATSAPP_SRD,
      }),
    ),
  );

  let failed = false;
  for (const result of results) {
    if (result.status === "rejected") console.error("Failed to push WhatsApp lead to Sell.do", result.reason);
    if (result.status === "rejected" || !result.value) failed = true;
  }

  // Gupshup retries on anything other than 2xx, so a Sell.do outage doesn't lose the lead.
  return new Response(null, { status: failed ? 502 : 200 });
}
