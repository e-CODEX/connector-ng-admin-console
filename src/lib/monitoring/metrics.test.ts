/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import { describe, expect, it, vi } from "vitest";
import type { MetricResponse } from "@/types/response/actuator";
import { RestApiError } from "@/lib/rest/rest-api-error";
import {
    formatCount,
    formatDuration,
    formatPercent,
    formatResponseTime,
    areMetricsUnavailable,
    isGroupUnavailable,
    loadMetricValues,
    METRIC_GROUPS,
    metricKey,
    statisticOf,
} from "@/lib/monitoring/metrics";

const metric = (name: string, measurements: MetricResponse["measurements"]): MetricResponse => ({ name, measurements });

describe("formatters", () => {
    it("should_format_durations_with_the_two_largest_units", () => {
        expect(formatDuration(45)).toBe("45 s");
        expect(formatDuration(12 * 60 + 5)).toBe("12 min 5 s");
        expect(formatDuration(2 * 3600)).toBe("2 h");
        expect(formatDuration(2 * 3600 + 5)).toBe("2 h");
        expect(formatDuration(3 * 86400 + 4 * 3600 + 59)).toBe("3 d 4 h");
        expect(formatDuration(0)).toBe("0 s");
        expect(formatDuration(undefined)).toBe("—");
    });

    it("should_format_percentages_counts_and_response_times", () => {
        expect(formatPercent(0.053)).toBe("5.3 %");
        expect(formatPercent(0.5)).toBe("50 %");
        expect(formatPercent(-1)).toBe("—");
        expect(formatCount(12345.4)).toBe("12,345");
        expect(formatCount(undefined)).toBe("—");
        expect(formatResponseTime(0.0123)).toBe("12 ms");
        expect(formatResponseTime(1.25)).toBe("1.3 s");
    });
});

describe("statisticOf", () => {
    it("should_read_one_statistic", () => {
        const timer = metric("http.server.requests", [
            { statistic: "COUNT", value: 10 },
            { statistic: "TOTAL_TIME", value: 2 },
        ]);

        expect(statisticOf(timer, "TOTAL_TIME")).toBe(2);
        expect(statisticOf(timer, "MAX")).toBeUndefined();
        expect(statisticOf(undefined, "VALUE")).toBeUndefined();
    });
});

describe("loadMetricValues", () => {
    it("should_fetch_each_exposed_metric_once", async () => {
        const getMetric = vi.fn(async (name: string) =>
            metric(name, [
                { statistic: "COUNT", value: 4 },
                { statistic: "TOTAL_TIME", value: 2 },
                { statistic: "MAX", value: 1 },
            ]),
        );
        const service = { listMetrics: async () => ({ names: ["http.server.requests"] }), getMetric };

        const values = await loadMetricValues(service, [
            { name: "http.server.requests", statistic: "COUNT" },
            { name: "http.server.requests", statistic: "TOTAL_TIME" },
            { name: "jvm.threads.live", statistic: "VALUE" },
        ]);

        expect(getMetric).toHaveBeenCalledTimes(1);
        expect(values.get(metricKey({ name: "http.server.requests", statistic: "COUNT" }))).toBe(4);
        expect(values.get(metricKey({ name: "http.server.requests", statistic: "TOTAL_TIME" }))).toBe(2);
        expect(values.get(metricKey({ name: "jvm.threads.live", statistic: "VALUE" }))).toBeUndefined();
    });

    it("should_count_zero_when_a_tag_matches_nothing", async () => {
        const service = {
            listMetrics: async () => ({ names: ["logback.events"] }),
            getMetric: async () => {
                throw new RestApiError(404, "No meter");
            },
        };
        const query = { name: "logback.events", tag: "level:error", statistic: "COUNT" } as const;

        const values = await loadMetricValues(service, [query]);

        expect(values.get(metricKey(query))).toBe(0);
    });

    it("should_return_no_metric_when_the_metrics_endpoint_is_not_exposed", async () => {
        const getMetric = vi.fn();
        const service = {
            listMetrics: async () => {
                throw new RestApiError(404, "Not Found");
            },
            getMetric,
        };

        const values = await loadMetricValues(service);

        expect(areMetricsUnavailable(values)).toBe(true);
        expect(getMetric).not.toHaveBeenCalled();
    });

    it("should_fail_when_the_metrics_cannot_be_listed", async () => {
        const service = {
            listMetrics: async () => {
                throw new RestApiError(503, "down");
            },
            getMetric: vi.fn(),
        };

        await expect(loadMetricValues(service)).rejects.toThrow("down");
    });

    it("should_leave_a_metric_out_when_its_call_fails", async () => {
        const service = {
            listMetrics: async () => ({ names: ["jvm.threads.live"] }),
            getMetric: async () => {
                throw new RestApiError(500, "boom");
            },
        };
        const query = { name: "jvm.threads.live", statistic: "VALUE" } as const;

        const values = await loadMetricValues(service, [query]);

        expect(values.get(metricKey(query))).toBeUndefined();
    });
});

describe("METRIC_GROUPS", () => {
    it("should_show_the_heap_usage_with_its_ratio", () => {
        const heap = METRIC_GROUPS.find((group) => group.id === "jvm")!.tiles.find((tile) => tile.id === "heap")!;

        expect(heap.view([768 * 1024 ** 2, 1024 ** 3])).toEqual({
            label: "Heap memory",
            value: "768 MB",
            hint: "of 1 GB (75 %)",
            ratio: 0.75,
            tone: "warning",
        });
    });

    it("should_tell_when_a_whole_group_is_not_exposed", () => {
        const logging = METRIC_GROUPS.find((group) => group.id === "logging")!;

        expect(isGroupUnavailable(logging, new Map())).toBe(true);
        expect(isGroupUnavailable(logging, new Map([[metricKey(logging.tiles[0].queries[0]), 0]]))).toBe(false);
    });
});
