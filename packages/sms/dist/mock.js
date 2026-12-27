import { countSegments } from "@tea-ledger/core";
export const mockAdapter = {
    name: "mock",
    async send({ to, body }) {
        const segments = countSegments(body);
        return { providerId: `mock-${Date.now()}`, segments, status: "queued" };
    },
};
export const mockLog = [];
export function clearMockLog() { mockLog.length = 0; }
//# sourceMappingURL=mock.js.map