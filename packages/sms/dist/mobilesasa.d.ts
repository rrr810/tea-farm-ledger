import type { SmsAdapter } from "./types.js";
/**
 * Mobile Sasa v2 sender.
 *
 * Uses a caller-provided trackingId so each persisted sms_messages row has a
 * stable provider reference. The token remains server-side in MOBILESASA_TOKEN.
 * `cost` returned by Mobile Sasa is SMS parts, not Kenyan shillings.
 */
export declare const MOBILE_SASA_PART_COST_CENTS = 60;
/** The only lifecycle states persisted by Tea Ledger's SMS audit trail. */
export type MobileSasaDeliveryStatus = "queued" | "sent" | "delivered" | "failed";
export type MobileSasaDeliveryLookup = {
    /** False means the provider did not return a usable delivery report. */
    found: boolean;
    status: MobileSasaDeliveryStatus;
    providerMessage: string | null;
    responseCode: string | null;
};
/**
 * Maps only documented Mobile Sasa DLR outcomes. The v2 send acknowledgement is
 * intentionally not promoted beyond `queued`: acceptance is not handset proof.
 */
export declare function mobileSasaDeliveryStatus(value: string | null | undefined): MobileSasaDeliveryStatus;
/**
 * Read-only Mobile Sasa v1 delivery-report lookup. This endpoint never sends,
 * retries, changes a recipient, or consumes an SMS unit.
 */
export declare function lookupMobileSasaDeliveryReport(opts: {
    token: string;
    messageId: string;
    fetchImpl?: typeof fetch;
}): Promise<MobileSasaDeliveryLookup>;
export declare function createMobileSasaAdapter(opts: {
    token: string;
    senderId?: string;
    /** Injectable only for contract tests. */
    fetchImpl?: typeof fetch;
    /** KES cents per billed SMS part used for the dashboard estimate. */
    partCostCents?: number;
}): SmsAdapter;
//# sourceMappingURL=mobilesasa.d.ts.map