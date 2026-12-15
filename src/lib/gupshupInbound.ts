// Reads customer messages out of a Gupshup WhatsApp webhook. Handles both
// payload formats Gupshup can send: Meta format (v3) and Gupshup format (v2).
// Delivery receipts, reactions, phone-app echoes and system events are ignored.

export type InboundWhatsAppMessage = { phone: string; name: string; text: string };

type Json = Record<string, unknown>;

const obj = (v: unknown): Json => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Json) : {});
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.map(obj) : []);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

const IGNORED_TYPES = new Set(["reaction", "system", "unsupported"]);

function toMessage(phone: unknown, name: unknown, type: string, text: string): InboundWhatsAppMessage | null {
  const digits = str(phone).replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15 || IGNORED_TYPES.has(type)) return null;
  return {
    phone: `+${digits}`,
    name: str(name).slice(0, 200) || `WhatsApp +${digits}`,
    text: text || `[${type || "message"} received, open WhatsApp to view]`,
  };
}

function metaText(message: Json, type: string): string {
  const content = obj(message[type]);
  const interactive = obj(message.interactive);
  return (
    str(content.body) || // text
    str(content.caption) || // image, video, document
    str(content.text) || // template button
    str(obj(interactive.button_reply).title) ||
    str(obj(interactive.list_reply).title)
  );
}

export function parseInboundMessages(payload: unknown): InboundWhatsAppMessage[] {
  const root = obj(payload);
  const found: (InboundWhatsAppMessage | null)[] = [];

  // Meta format (v3)
  for (const entry of list(root.entry)) {
    for (const change of list(entry.changes)) {
      if (change.field !== "messages") continue;
      const value = obj(change.value);
      const contacts = list(value.contacts);
      for (const message of list(value.messages)) {
        const contact = contacts.find((c) => c.wa_id === message.from) ?? contacts[0];
        const type = str(message.type);
        found.push(toMessage(message.from, obj(contact?.profile).name, type, metaText(message, type)));
      }
    }
  }

  // Gupshup format (v2)
  if (root.type === "message") {
    const message = obj(root.payload);
    const sender = obj(message.sender);
    const content = obj(message.payload);
    const text = str(content.text) || str(content.caption) || str(content.title);
    found.push(toMessage(message.source || sender.phone, sender.name, str(message.type), text));
  }

  return found.filter((m) => m !== null);
}
