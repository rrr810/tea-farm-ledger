import { z } from "zod";
export declare const EventType: {
    readonly WORKER_REGISTERED: "worker.registered";
    readonly WORKER_PHONE_CHANGED: "worker.phone_changed";
    readonly WORKER_VERIFIED: "worker.verified";
    readonly EMPLOYMENT_STARTED: "employment.started";
    readonly EMPLOYMENT_ENDED: "employment.ended";
    readonly DAY_PLUCKING_SET: "day.plucking_set";
    readonly PLUCK_LOGGED: "pluck.logged";
    readonly PLUCK_CORRECTED: "pluck.corrected";
    readonly DAY_CONFIRMED: "day.confirmed";
    readonly WEEK_SUBMITTED: "week.submitted";
    readonly RATE_SET: "rate.set";
    readonly FACTORY_SLIP_ENTERED: "factory.slip_entered";
    readonly DEVICE_ENROLLED: "device.enrolled";
    readonly DEVICE_REVOKED: "device.revoked";
    readonly CORRECTION_REQUESTED: "correction.requested";
};
export type EventTypeValue = (typeof EventType)[keyof typeof EventType];
export declare const eventSchema: z.ZodObject<{
    event_id: z.ZodString;
    farm_id: z.ZodString;
    device_id: z.ZodOptional<z.ZodString>;
    author: z.ZodString;
    event_type: z.ZodString;
    payload: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    business_date: z.ZodString;
    client_timestamp: z.ZodString;
    server_received_at: z.ZodOptional<z.ZodString>;
    seq: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    event_id: string;
    farm_id: string;
    author: string;
    event_type: string;
    payload: Record<string, unknown>;
    business_date: string;
    client_timestamp: string;
    device_id?: string | undefined;
    server_received_at?: string | undefined;
    seq?: number | undefined;
}, {
    event_id: string;
    farm_id: string;
    author: string;
    event_type: string;
    payload: Record<string, unknown>;
    business_date: string;
    client_timestamp: string;
    device_id?: string | undefined;
    server_received_at?: string | undefined;
    seq?: number | undefined;
}>;
export type LedgerEvent = z.infer<typeof eventSchema>;
export declare function generateEventId(): string;
export declare function nowIso(): string;
//# sourceMappingURL=events.d.ts.map