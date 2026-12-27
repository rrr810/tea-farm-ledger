import { countSegments, isGsm7 } from "@tea-ledger/core";
/**
 * Mobile Sasa v2 sender.
 *
 * Uses a caller-provided trackingId so each persisted sms_messages row has a
 * stable provider reference. The token remains server-side in MOBILESASA_TOKEN.
 * `cost` returned by Mobile Sasa is SMS parts, not Kenyan shillings.
 */
export const MOBILE_SASA_PART_COST_CENTS = 60;
/**
 * Maps only documented Mobile Sasa DLR outcomes. The v2 send acknowledgement is
 * intentionally not promoted beyond `queued`: acceptance is not handset proof.
 */
export function mobileSasaDeliveryStatus(value) {
    const normalised = (value ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");
    if (/(failed|rejected|expired|unreachable|undelivered|deliveryimpossible|absentsubscriber|blacklisted)/.test(normalised)) {
        return "failed";
    }
    if (/(delivered|delivrd)/.test(normalised))
        return "delivered";
    if (/(sent|acceptedbycarrier|carrieraccepted)/.test(normalised))
        return "sent";
    return "queued";
}
/**
 * Read-only Mobile Sasa v1 delivery-report lookup. This endpoint never sends,
 * retries, changes a recipient, or consumes an SMS unit.
 */
export async function lookupMobileSasaDeliveryReport(opts) {
    if (!opts.token)
        throw new Error("Mobile Sasa token is not configured");
    if (!opts.messageId)
        throw new Error("Mobile Sasa messageId is required for delivery lookup");
    const fetchImpl = opts.fetchImpl ?? fetch;
    const res = await fetchImpl("https://api.mobilesasa.com/v1/dlr", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${opts.token}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ messageId: opts.messageId }),
    });
    const json = (await res.json().catch(() => null));
    const providerMessage = typeof json?.message === "string" ? json.message : null;
    const responseCode = typeof json?.responseCode === "string" ? json.responseCode : null;
    if (!res.ok || json?.status !== true) {
        return { found: false, status: "queued", providerMessage, responseCode };
    }
    return {
        found: true,
        status: mobileSasaDeliveryStatus(providerMessage),
        providerMessage,
        responseCode,
    };
}
export function createMobileSasaAdapter(opts) {
    const fetchImpl = opts.fetchImpl ?? fetch;
    const senderId = opts.senderId ?? "MOBILESASA";
    const partCostCents = opts.partCostCents ?? MOBILE_SASA_PART_COST_CENTS;
    return {
        name: "mobilesasa",
        async send({ to, body, trackingId }) {
            if (!opts.token)
                throw new Error("Mobile Sasa token is not configured");
            if (!isGsm7(body))
                throw new Error("Daily SMS must be GSM-7 text");
            if (!trackingId)
                throw new Error("Mobile Sasa trackingId is required");
            const res = await fetchImpl("https://api.mobilesasa.com/v2/send/message", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${opts.token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    senderID: senderId,
                    phone: to,
                    message: body,
                    trackingId,
                }),
            });
            const json = (await res.json().catch(() => null));
            if (!res.ok || json?.status !== true || !json.messageId) {
                const detail = json?.message ?? json?.responseCode ?? `HTTP ${res.status}`;
                throw new Error(`Mobile Sasa send failed: ${detail}`);
            }
            const localSegments = countSegments(body);
            const billedParts = Number.isInteger(json.cost) && Number(json.cost) > 0 ? Number(json.cost) : localSegments;
            return {
                providerId: json.messageId,
                segments: billedParts,
                costEstimateCents: billedParts * partCostCents,
                status: "queued",
            };
        },
    };
}
//# sourceMappingURL=mobilesasa.js.map