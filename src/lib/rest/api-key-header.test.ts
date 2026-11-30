/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import { describe, expect, it } from "vitest";
import { apiKeyHeader } from "@/lib/rest/api-key-header";

const OUTBOUND = ["api", "v1", "messages", "outbound"];
const EVIDENCE_TRIGGER = ["api", "v1", "messages", "evidence-trigger"];

describe("apiKeyHeader", () => {
    const testing = { appMode: "TESTING_CONSOLE", apiKey: "secret-key", method: "POST" } as const;

    it("should_add_the_api_key_when_sending_an_outbound_message", () => {
        expect(apiKeyHeader({ ...testing, path: OUTBOUND })).toEqual({ "X-Api-Key": "secret-key" });
    });

    it("should_add_the_api_key_when_triggering_an_evidence", () => {
        expect(apiKeyHeader({ ...testing, path: EVIDENCE_TRIGGER })).toEqual({ "X-Api-Key": "secret-key" });
    });

    it("should_not_add_the_api_key_to_other_endpoints", () => {
        expect(apiKeyHeader({ ...testing, path: ["api", "v1", "admin", "messages", "outbound", "test"] })).toEqual({});
        expect(apiKeyHeader({ ...testing, method: "GET", path: OUTBOUND })).toEqual({});
        expect(apiKeyHeader({ ...testing, method: "GET", path: ["api", "v1", "admin", "messages"] })).toEqual({});
    });

    it("should_not_add_the_api_key_in_the_admin_console", () => {
        expect(apiKeyHeader({ ...testing, appMode: "ADMIN_CONSOLE", path: OUTBOUND })).toEqual({});
        expect(apiKeyHeader({ ...testing, appMode: "ADMIN_CONSOLE", path: EVIDENCE_TRIGGER })).toEqual({});
    });

    it("should_not_add_the_header_when_no_api_key_is_configured", () => {
        expect(apiKeyHeader({ ...testing, apiKey: undefined, path: OUTBOUND })).toEqual({});
    });
});
