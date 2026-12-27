import { type DbClient } from "./db.js";
export declare const MAX_ID_PHOTO_BYTES = 1250000;
export declare const ID_PHOTO_CONTENT_TYPES: readonly ["image/jpeg", "image/png", "image/webp"];
export type IdPhotoContentType = (typeof ID_PHOTO_CONTENT_TYPES)[number];
export type IdentityPhotoInput = {
    contentType: string;
    base64: string;
};
export type DecodedIdentityPhoto = {
    contentType: IdPhotoContentType;
    bytes: Buffer;
    sha256: string;
};
export type IdentityProfileSummary = {
    worker_id: string;
    farm_id: string;
    full_name: string;
    phone_e164: string | null;
    status: string;
    verified: boolean;
    created_at: string | Date;
    has_identity: boolean;
    has_id_photo: boolean;
    identity_recorded_at: string | Date | null;
};
export type IdentityProfile = IdentityProfileSummary & {
    national_id_number: string | null;
    identity_consent_at: string | Date | null;
    identity_consent_author: string | null;
    id_photo: {
        content_type: IdPhotoContentType;
        byte_size: number;
        captured_at: string | Date;
    } | null;
};
export declare function decodeIdentityPhoto(input: IdentityPhotoInput): DecodedIdentityPhoto;
export declare function assertWorkerIdentityAvailable(opts: {
    farmId: string;
    nationalIdNumber: string;
    dbClient?: DbClient;
}): Promise<{
    normalizedId: string;
    lookup: string;
}>;
export declare function recordWorkerIdentity(opts: {
    farmId: string;
    workerId: string;
    nationalIdNumber: string;
    consentAuthor: string;
    photo?: DecodedIdentityPhoto;
    dbClient?: DbClient;
}): Promise<{
    identityId: string;
    hasPhoto: boolean;
}>;
export declare function listWorkerIdentitySummaries(farmId: string, dbClient?: DbClient): Promise<IdentityProfileSummary[]>;
export declare function getWorkerIdentityProfile(opts: {
    farmId: string;
    workerId: string;
    dbClient?: DbClient;
}): Promise<IdentityProfile | null>;
export declare function getWorkerIdentityPhoto(opts: {
    farmId: string;
    workerId: string;
    dbClient?: DbClient;
}): Promise<{
    contentType: IdPhotoContentType;
    bytes: Buffer;
} | null>;
//# sourceMappingURL=worker-identity.d.ts.map