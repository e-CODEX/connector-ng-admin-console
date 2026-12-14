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
import type { MetricSample } from "@/lib/monitoring/metric-history";
import { appendSample, describeTrend, trendPoints } from "@/lib/monitoring/metric-history";
import type { MetricTileDefinition } from "@/lib/monitoring/metrics";
import { formatCount, metricKey } from "@/lib/monitoring/metrics";

const query = { name: "http.server.requests", statistic: "COUNT" } as const;
const KEY = metricKey(query);
const sample = (minute: number, value: number | undefined): MetricSample => ({ time: minute * 60_000, values: new Map([[KEY, value]]) });
const tile = (kind: "value" | "rate"): MetricTileDefinition => ({
    id: "t",
    queries: [query],
    view: () => ({ label: "T", value: "", tone: "default" }),
    trend: { kind, format: formatCount },
});

describe("appendSample", () => {
    it("should_keep_the_last_samples_only", () => {
        let history: MetricSample[] = [];
        for (let minute = 0; minute < 5; minute++) history = appendSample(history, sample(minute, minute), 3);

        expect(history.map((s) => s.time / 60_000)).toEqual([2, 3, 4]);
    });
});

describe("trendPoints", () => {
    it("should_give_the_values_of_a_gauge", () => {
        expect(trendPoints([sample(0, 5), sample(1, undefined), sample(2, 7)], tile("value"))).toEqual([
            { time: 0, value: 5 },
            { time: 60_000, value: undefined },
            { time: 120_000, value: 7 },
        ]);
    });

    it("should_give_the_rate_per_minute_of_a_counter", () => {
        const points = trendPoints([sample(0, 100), sample(0.5, 130), sample(1.5, 190)], tile("rate"));

        expect(points.map((point) => point.value)).toEqual([undefined, 60, 60]);
    });

    it("should_leave_a_gap_when_the_counter_restarts", () => {
        const points = trendPoints([sample(0, 500), sample(1, 10), sample(2, 40)], tile("rate"));

        expect(points.map((point) => point.value)).toEqual([undefined, undefined, 30]);
    });

    it("should_give_no_trend_for_a_tile_without_one", () => {
        expect(trendPoints([sample(0, 1)], { ...tile("value"), trend: undefined })).toEqual([]);
    });
});

describe("describeTrend", () => {
    it("should_describe_the_range_and_the_latest_value", () => {
        const points = [
            { time: 0, value: 4 },
            { time: 60_000, value: undefined },
            { time: 120_000, value: 9 },
            { time: 180_000, value: 6 },
        ];

        expect(describeTrend("Live threads", points, formatCount)).toBe("Live threads over the last 3 min: from 4 to 9, now 6.");
    });

    it("should_say_when_there_are_not_enough_values", () => {
        expect(describeTrend("Live threads", [{ time: 0, value: 4 }], formatCount)).toBe("Live threads: not enough values yet.");
    });
});
