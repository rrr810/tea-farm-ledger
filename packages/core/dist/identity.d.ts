/**
 * Normalize a Kenyan national-ID-style number for private worker identity
 * records. We deliberately accept a conservative numeric range instead of
 * trying to infer document type or citizenship from the number.
 */
export type NationalIdResult = {
    ok: true;
    value: string;
} | {
    ok: false;
    reason: string;
    code: string;
};
export declare function normalizeNationalIdNumber(input: string): NationalIdResult;
//# sourceMappingURL=identity.d.ts.map