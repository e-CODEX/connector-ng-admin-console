/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import type { MetricTileDefinition, MetricValues } from "@/lib/monitoring/metrics";
import { metricKey } from "@/lib/monitoring/metrics";

export interface MetricSample {
    time: number;
    values: MetricValues;
}

export const MAX_SAMPLES = 30;

export interface TrendPoint {
    time: number;
    value: number | undefined;
}

export function appendSample(history: MetricSample[], sample: MetricSample, max = MAX_SAMPLES): MetricSample[] {
    return [...history, sample].slice(-max);
}

/**
 * The trend of a tile over the history: the value of its first query, or for a counter its rate per minute between
 * two samples. A counter that went down (the connector restarted) has no rate for that interval.
 */
export function trendPoints(history: MetricSample[], tile: MetricTileDefinition): TrendPoint[] {
    if (!tile.trend) return [];

    const key = metricKey(tile.queries[0]);
    return history.map((sample, index) => {
        const value = sample.values.get(key);
        if (tile.trend!.kind === "value") return { time: sample.time, value };

        const previous = history[index - 1];
        const previousValue = previous?.values.get(key);
        const minutes = previous ? (sample.time - previous.time) / 60_000 : 0;
        if (value === undefined || previousValue === undefined || minutes <= 0 || value < previousValue) {
            return { time: sample.time, value: undefined };
        }
        return { time: sample.time, value: (value - previousValue) / minutes };
    });
}

export function describeTrend(
    label: string,
    points: TrendPoint[],
    format: (value: number | undefined) => string,
): string {
    const values = points.map((point) => point.value).filter((value): value is number => value !== undefined);
    if (values.length < 2) return `${label}: not enough values yet.`;

    const minutes = Math.max(1, Math.round((points[points.length - 1].time - points[0].time) / 60_000));
    return `${label} over the last ${minutes} min: from ${format(Math.min(...values))} to ${format(Math.max(...values))}, now ${format(values[values.length - 1])}.`;
}
