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
import { formatDetailValue, healthComponentViews, humanize, toHealthStatus } from "@/lib/monitoring/health";

describe("toHealthStatus", () => {
    it("should_map_the_actuator_statuses", () => {
        expect(toHealthStatus("UP")).toBe("UP");
        expect(toHealthStatus("DOWN")).toBe("DOWN");
        expect(toHealthStatus("OUT_OF_SERVICE")).toBe("DEGRADED");
        expect(toHealthStatus("SOMETHING_ELSE")).toBe("UNKNOWN");
        expect(toHealthStatus(undefined)).toBe("UNKNOWN");
    });
});

describe("humanize", () => {
    it("should_turn_a_key_into_a_label", () => {
        expect(humanize("validationQuery")).toBe("Validation query");
        expect(humanize("xaConnectionFactory")).toBe("Xa connection factory");
        expect(humanize("bucket_name")).toBe("Bucket name");
    });
});

describe("formatDetailValue", () => {
    it("should_format_byte_amounts_numbers_and_booleans", () => {
        expect(formatDetailValue("total", 1024 * 1024 * 1024)).toBe("1 GB");
        expect(formatDetailValue("maxSize", 2048)).toBe("2 KB");
        expect(formatDetailValue("active", 12345)).toBe("12,345");
        expect(formatDetailValue("exists", true)).toBe("Yes");
        expect(formatDetailValue("database", "PostgreSQL")).toBe("PostgreSQL");
    });

    it("should_skip_what_cannot_be_shown_as_text", () => {
        expect(formatDetailValue("nested", { a: 1 })).toBeNull();
        expect(formatDetailValue("list", [1, 2])).toBeNull();
        expect(formatDetailValue("empty", "")).toBeNull();
        expect(formatDetailValue("missing", null)).toBeNull();
    });
});

describe("healthComponentViews", () => {
    it("should_order_the_known_components_first_and_leave_out_the_probes", () => {
        const views = healthComponentViews({
            zeta: { status: "UP" },
            ping: { status: "UP" },
            livenessState: { status: "UP" },
            readinessState: { status: "UP" },
            diskSpace: { status: "UP" },
            db: { status: "UP" },
            alpha: { status: "UP" },
        });

        expect(views.map((view) => view.name)).toEqual(["db", "diskSpace", "ping", "alpha", "zeta"]);
    });

    it("should_describe_a_component_with_its_details", () => {
        const [disk] = healthComponentViews({
            diskSpace: { status: "UP", details: { total: 1024 ** 3, free: 512 * 1024 ** 2, exists: true, path: "/data" } },
        });

        expect(disk).toEqual({
            name: "diskSpace",
            title: "Disk space",
            status: "UP",
            informational: false,
            details: [
                { label: "Total", value: "1 GB" },
                { label: "Free", value: "512 MB" },
                { label: "Exists", value: "Yes" },
                { label: "Path", value: "/data" },
            ],
        });
    });

    it("should_show_the_details_of_a_single_nested_component_directly", () => {
        const [jms] = healthComponentViews({
            jms: { status: "UP", components: { xaConnectionFactory: { status: "UP", details: { provider: "ActiveMQ" } } } },
        });

        expect(jms.details).toEqual([{ label: "Provider", value: "ActiveMQ" }]);
    });

    it("should_list_several_nested_components_with_their_status", () => {
        const [jms] = healthComponentViews({
            jms: {
                status: "DOWN",
                components: {
                    first: { status: "UP", details: { provider: "A" } },
                    second: { status: "OUT_OF_SERVICE" },
                },
            },
        });

        expect(jms.status).toBe("DOWN");
        expect(jms.details).toEqual([
            { label: "First", value: "UP" },
            { label: "First · Provider", value: "A" },
            { label: "Second", value: "DEGRADED" },
        ]);
    });

    it("should_flag_the_database_pool_as_informational", () => {
        const [pool] = healthComponentViews({ databasePool: { status: "UP" } });

        expect(pool.title).toBe("Database pool");
        expect(pool.informational).toBe(true);
    });
});
