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
import type { AppConfig } from "@/config/config";
import { toPublicAppConfig } from "@/config/config";

describe("toPublicAppConfig", () => {
    it("should_strip_the_secrets_from_the_configuration", () => {
        const config: AppConfig = {
            appMode: "TESTING_CONSOLE",
            apiUrl: "http://backend",
            bffUrl: "http://bff",
            defaultOriginalSender: "alice",
            defaultFinalRecipient: "bob",
            basicAuthUser: "actuator",
            basicAuthPassword: "password",
            backendApiKey: "secret-key",
        };

        expect(toPublicAppConfig(config)).toEqual({
            appMode: "TESTING_CONSOLE",
            apiUrl: "http://backend",
            bffUrl: "http://bff",
            defaultOriginalSender: "alice",
            defaultFinalRecipient: "bob",
        });
    });
});
