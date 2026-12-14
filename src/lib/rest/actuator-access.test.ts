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
import { actuatorAccess } from "@/lib/rest/actuator-access";

const path = (value: string) => value.split("/");

describe("actuatorAccess", () => {
    it("should_allow_the_readiness_probe_and_the_build_info_without_a_session", () => {
        expect(actuatorAccess("GET", path("actuator/health/readiness"))).toBe("public");
        expect(actuatorAccess("GET", path("actuator/info"))).toBe("public");
    });

    it("should_keep_the_health_details_the_liveness_and_the_metrics_for_administrators", () => {
        expect(actuatorAccess("GET", path("actuator/health"))).toBe("admin");
        expect(actuatorAccess("GET", path("actuator/health/liveness"))).toBe("admin");
        expect(actuatorAccess("GET", path("actuator/metrics"))).toBe("admin");
        expect(actuatorAccess("GET", path("actuator/metrics/jvm.memory.used"))).toBe("admin");
    });

    it("should_deny_the_other_actuator_endpoints", () => {
        for (const denied of ["actuator", "actuator/env", "actuator/prometheus", "actuator/loggers", "actuator/health/db", "actuator/metrics/a/b"]) {
            expect(actuatorAccess("GET", path(denied)), denied).toBe("denied");
        }
    });

    it("should_deny_a_metric_name_that_resolves_to_another_endpoint", () => {
        expect(actuatorAccess("GET", ["actuator", "metrics", ".."])).toBe("denied");
        expect(actuatorAccess("GET", ["actuator", "metrics", "."])).toBe("denied");
    });

    it("should_deny_any_write", () => {
        expect(actuatorAccess("POST", path("actuator/health"))).toBe("denied");
        expect(actuatorAccess("POST", path("actuator/info"))).toBe("denied");
        expect(actuatorAccess("DELETE", path("actuator/metrics"))).toBe("denied");
    });
});
