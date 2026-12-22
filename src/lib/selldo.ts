// Pushes website form submissions into Sell.do CRM as leads.
// Server-only: the API key comes from SELLDO_API_KEY and must never be
// exposed to the client (no NEXT_PUBLIC_ prefix).

const SELLDO_ENDPOINT = "https://app.sell.do/api/leads/create";

// Forms that represent a sales lead. Newsletter signups (email only) are skipped.
const LEAD_FORMS = new Set([
  "contact",
  "project-enquiry",
  "callback-request",
  "home-callback",
  "upcoming-project-interest",
  "brochure-download",
]);

const LEAD_KEYS = new Set(["Name", "Phone", "Email"]);

export async function pushLeadToSellDo(
  formName: string,
  formTitle: string,
  fields: Record<string, string>,
): Promise<boolean> {
  if (!LEAD_FORMS.has(formName)) return false;

  const phone = (fields.Phone || "").replace(/[^\d+]/g, "");
  const email = (fields.Email || "").trim();
  if (!phone && !email) return false;

  // Everything that isn't a core contact field goes into the lead note,
  // e.g. Project, Interested in, Enquiring as, Message, Preferred time.
  const noteParts = [`Website: ${formTitle}`];
  for (const [key, value] of Object.entries(fields)) {
    if (!LEAD_KEYS.has(key) && value.trim()) noteParts.push(`${key}: ${value.trim()}`);
  }

  return createSellDoLead({
    name: (fields.Name || "").trim(),
    phone,
    email,
    note: noteParts.join("\n"),
    campaignSrd: process.env.SELLDO_CAMPAIGN_SRD,
  });
}

export type SellDoLead = {
  name: string;
  phone: string;
  email?: string;
  note: string;
  campaignSrd?: string;
};

// Sell.do refuses a request while it is still saving another one for the same
// person, e.g. when a customer sends two WhatsApp messages at once.
export class SellDoBusyError extends Error {}

// Creates a lead with a note. Returns false if the API key is missing and
// throws if Sell.do is unreachable or rejects the lead (SellDoBusyError if it
// only needs to be tried again later).
export async function createSellDoLead(lead: SellDoLead): Promise<boolean> {
  const apiKey = process.env.SELLDO_API_KEY;
  if (!apiKey) {
    console.warn("SELLDO_API_KEY is not set; skipping Sell.do lead push");
    return false;
  }

  const params = new URLSearchParams({
    api_key: apiKey,
    "sell_do[form][lead][name]": lead.name,
    "sell_do[form][lead][phone]": lead.phone,
    "sell_do[form][lead][email]": lead.email || "",
    "sell_do[form][note][content]": lead.note.slice(0, 2000),
  });
  if (lead.campaignSrd) params.set("sell_do[campaign][srd]", lead.campaignSrd);

  // POST body (not query string) so the key never lands in URLs or logs.
  const res = await fetch(SELLDO_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
    signal: AbortSignal.timeout(8000),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Sell.do responded ${res.status}: ${text.slice(0, 300)}`);
  }
  // Sell.do can answer 200 with an error payload; don't count that as saved.
  try {
    const json = JSON.parse(text) as { sell_do_lead_id?: unknown; error?: unknown; errors?: unknown };
    // Sell.do always sends `"error": []`; only a non-empty error with no lead id is a failure.
    const hasError = (v: unknown) => (Array.isArray(v) ? v.length > 0 : Boolean(v));
    if (json && !json.sell_do_lead_id && (hasError(json.error) || hasError(json.errors))) {
      const message = `Sell.do rejected the lead: ${text.slice(0, 300)}`;
      throw /currently in progress/i.test(text) ? new SellDoBusyError(message) : new Error(message);
    }
  } catch (err) {
    if (err instanceof SyntaxError) return true; // non-JSON 200 body: treat as accepted
    throw err;
  }
  return true;
}

// Waits and tries again until the lead is saved; throws the last error if it
// never is. The random extra wait keeps messages sent together from colliding again.
export async function retrySellDoLead(lead: SellDoLead, waitsMs = [3000, 6000, 12000]): Promise<void> {
  let lastError: unknown;
  for (const wait of waitsMs) {
    await new Promise((resolve) => setTimeout(resolve, wait * (1 + Math.random() * 0.5)));
    try {
      if (await createSellDoLead(lead)) return;
      lastError = new Error("SELLDO_API_KEY is not set");
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}
