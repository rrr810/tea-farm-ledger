/**
 * Kenyan phone normalization — Decision #19, #17
 * Accepts 07xx, 01xx, 2547..., +254..., 7xx, 1xx
 * Normalizes to E.164: +2547xxxxxxxx or +2541xxxxxxxx
 */
export declare const KENYAN_E164_REGEX: RegExp;
export declare const KENYAN_07_REGEX: RegExp;
export type NormalizationResult = {
    ok: true;
    e164: string;
} | {
    ok: false;
    reason: string;
};
export declare function normalizeKePhone(input: string): NormalizationResult;
export declare function isValidKePhone(input: string): boolean;
export declare function maskPhone(e164: string): string;
//# sourceMappingURL=phone.d.ts.map