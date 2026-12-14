/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import type { MetricResponse, MetricStatistic } from "@/types/response/actuator";
import type { ActuatorService } from "@/services/actuator";
import { RestApiError } from "@/lib/rest/rest-api-error";
import { formatBytes } from "@/utils";

export interface MetricQuery {
    name: string;
    tag?: string;
    statistic: MetricStatistic;
}

export type MetricTone = "default" | "warning" | "danger";

export type MetricValues = Map<string, number | undefined>;

export interface MetricTileView {
    label: string;
    value: string;
    hint?: string;
    /** 0..1, for a usage bar. */
    ratio?: number;
    tone: MetricTone;
}

/** How a tile draws its trend: the value of its first query over time, or its rate per minute (for counters). */
export interface MetricTrendDefinition {
    kind: "value" | "rate";
    /** Formats a point of the trend (tooltip, summary). */
    format: (value: number | undefined) => string;
    /** Shown under the chart, e.g. "per minute". */
    caption?: string;
}

export interface MetricTileDefinition {
    id: string;
    queries: MetricQuery[];
    /** Builds the tile from the values of its queries (same order); `undefined` values are not exposed. */
    view: (values: Array<number | undefined>) => MetricTileView;
    trend?: MetricTrendDefinition;
}

export interface MetricGroupDefinition {
    id: string;
    title: string;
    tiles: MetricTileDefinition[];
}

export const metricKey = ({ name, tag, statistic }: MetricQuery) => `${name}|${tag ?? ""}|${statistic}`;

const NOT_AVAILABLE = "—";

export function formatCount(value: number | undefined): string {
    return value === undefined ? NOT_AVAILABLE : Math.round(value).toLocaleString("en-GB");
}

export function formatPercent(ratio: number | undefined): string {
    if (ratio === undefined || ratio < 0) return NOT_AVAILABLE;
    const percent = ratio * 100;
    return `${percent < 10 ? percent.toFixed(1) : Math.round(percent)} %`;
}

/** Seconds as the largest unit and the next one: "3 d 4 h", "5 h 12 min", "2 h", "12 min 5 s", "45 s". */
export function formatDuration(seconds: number | undefined): string {
    if (seconds === undefined || seconds < 0) return NOT_AVAILABLE;

    const units: Array<[string, number]> = [
        ["d", 86_400],
        ["h", 3_600],
        ["min", 60],
        ["s", 1],
    ];
    const total = Math.floor(seconds);
    const index = units.findIndex(([, size]) => total >= size);
    if (index === -1) return "0 s";

    const [unit, size] = units[index];
    const parts = [`${Math.floor(total / size)} ${unit}`];
    const next = units[index + 1];
    if (next) {
        const minor = Math.floor((total % size) / next[1]);
        if (minor > 0) parts.push(`${minor} ${next[0]}`);
    }
    return parts.join(" ");
}

/** Seconds as milliseconds ("12 ms", "1.2 s" above a second). */
export function formatResponseTime(seconds: number | undefined): string {
    if (seconds === undefined || seconds < 0) return NOT_AVAILABLE;
    if (seconds >= 1) return `${seconds.toFixed(seconds >= 10 ? 0 : 1)} s`;
    return `${Math.round(seconds * 1000)} ms`;
}

export function formatMemory(value: number | undefined): string {
    return value === undefined || value < 0 ? NOT_AVAILABLE : formatBytes(value);
}

/** The value of one statistic of a metric response, or `undefined` when it is not part of it. */
export function statisticOf(metric: MetricResponse | undefined, statistic: MetricStatistic): number | undefined {
    const value = metric?.measurements?.find((measurement) => measurement.statistic === statistic)?.value;
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

const gauge = (name: string, tag?: string): MetricQuery => ({ name, tag, statistic: "VALUE" });
const count = (name: string, tag?: string): MetricQuery => ({ name, tag, statistic: "COUNT" });

const formatRate = (value: number | undefined) =>
    value === undefined
        ? NOT_AVAILABLE
        : `${value < 10 ? value.toFixed(1) : Math.round(value).toLocaleString("en-GB")} / min`;
const VALUE_COUNT_TREND: MetricTrendDefinition = { kind: "value", format: formatCount };
const RATE_TREND: MetricTrendDefinition = { kind: "rate", format: formatRate, caption: "per minute" };

const countTile = (
    id: string,
    label: string,
    query: MetricQuery,
    warnAbove?: number,
    hint?: string,
    trend?: MetricTrendDefinition,
): MetricTileDefinition => ({
    id,
    trend,
    queries: [query],
    view: ([value]) => ({
        label,
        value: formatCount(value),
        hint,
        tone: warnAbove !== undefined && value !== undefined && value > warnAbove ? "warning" : "default",
    }),
});

/** The metrics shown on the monitoring page (Spring Boot / Micrometer names). */
export const METRIC_GROUPS: MetricGroupDefinition[] = [
    {
        id: "jvm",
        title: "JVM",
        tiles: [
            {
                id: "heap",
                trend: { kind: "value", format: formatMemory },
                queries: [gauge("jvm.memory.used", "area:heap"), gauge("jvm.memory.max", "area:heap")],
                view: ([used, max]) => {
                    const ratio = used !== undefined && max !== undefined && max > 0 ? used / max : undefined;
                    return {
                        label: "Heap memory",
                        value: formatMemory(used),
                        hint: ratio === undefined ? undefined : `of ${formatMemory(max)} (${formatPercent(ratio)})`,
                        ratio,
                        tone:
                            ratio === undefined
                                ? "default"
                                : ratio >= 0.9
                                  ? "danger"
                                  : ratio >= 0.75
                                    ? "warning"
                                    : "default",
                    };
                },
            },
            {
                id: "cpu",
                trend: { kind: "value", format: formatPercent },
                queries: [gauge("process.cpu.usage")],
                view: ([usage]) => ({
                    label: "Process CPU",
                    value: formatPercent(usage),
                    ratio: usage,
                    tone:
                        usage !== undefined && usage >= 0.9
                            ? "danger"
                            : usage !== undefined && usage >= 0.75
                              ? "warning"
                              : "default",
                }),
            },
            countTile("threads", "Live threads", gauge("jvm.threads.live"), undefined, undefined, VALUE_COUNT_TREND),
            {
                id: "uptime",
                queries: [gauge("process.uptime")],
                view: ([uptime]) => ({ label: "Uptime", value: formatDuration(uptime), tone: "default" }),
            },
        ],
    },
    {
        id: "database-pool",
        title: "Database pool",
        tiles: [
            countTile(
                "active",
                "Active connections",
                gauge("hikaricp.connections.active"),
                undefined,
                undefined,
                VALUE_COUNT_TREND,
            ),
            countTile("idle", "Idle connections", gauge("hikaricp.connections.idle")),
            countTile("max", "Max connections", gauge("hikaricp.connections.max")),
            countTile(
                "pending",
                "Pending threads",
                gauge("hikaricp.connections.pending"),
                0,
                "Waiting for a connection",
                VALUE_COUNT_TREND,
            ),
        ],
    },
    {
        id: "http",
        title: "HTTP requests",
        tiles: [
            countTile(
                "requests",
                "Requests",
                count("http.server.requests"),
                undefined,
                "Since the connector started",
                RATE_TREND,
            ),
            {
                id: "server-errors",
                trend: RATE_TREND,
                queries: [count("http.server.requests", "outcome:SERVER_ERROR")],
                view: ([errors]) => ({
                    label: "Server errors",
                    value: formatCount(errors),
                    hint: "5xx responses",
                    tone: errors !== undefined && errors > 0 ? "danger" : "default",
                }),
            },
            {
                id: "mean-time",
                queries: [count("http.server.requests"), { name: "http.server.requests", statistic: "TOTAL_TIME" }],
                view: ([requests, totalTime]) => ({
                    label: "Mean response time",
                    value:
                        requests && totalTime !== undefined ? formatResponseTime(totalTime / requests) : NOT_AVAILABLE,
                    tone: "default",
                }),
            },
            {
                id: "max-time",
                queries: [{ name: "http.server.requests", statistic: "MAX" }],
                view: ([max]) => ({
                    label: "Max response time",
                    value: formatResponseTime(max),
                    hint: "Recent requests",
                    tone: "default",
                }),
            },
        ],
    },
    {
        id: "logging",
        title: "Logging",
        tiles: [
            {
                id: "errors",
                trend: RATE_TREND,
                queries: [count("logback.events", "level:error")],
                view: ([errors]) => ({
                    label: "Errors logged",
                    value: formatCount(errors),
                    tone: errors !== undefined && errors > 0 ? "danger" : "default",
                }),
            },
            {
                id: "warnings",
                trend: RATE_TREND,
                queries: [count("logback.events", "level:warn")],
                view: ([warnings]) => ({
                    label: "Warnings logged",
                    value: formatCount(warnings),
                    tone: warnings !== undefined && warnings > 0 ? "warning" : "default",
                }),
            },
        ],
    },
];

/** Every distinct query of the given groups. */
export function metricQueries(groups: MetricGroupDefinition[] = METRIC_GROUPS): MetricQuery[] {
    const byKey = new Map<string, MetricQuery>();
    for (const group of groups) {
        for (const tile of group.tiles) {
            for (const query of tile.queries) byKey.set(metricKey(query), query);
        }
    }
    return [...byKey.values()];
}

/** True when none of the metrics is exposed (e.g. the metrics endpoint is not exposed at all). */
export function areMetricsUnavailable(values: MetricValues, groups: MetricGroupDefinition[] = METRIC_GROUPS): boolean {
    return groups.every((group) => isGroupUnavailable(group, values));
}

/** True when none of the group's metrics is exposed by the connector. */
export function isGroupUnavailable(group: MetricGroupDefinition, values: MetricValues): boolean {
    return group.tiles.every((tile) => tile.queries.every((query) => values.get(metricKey(query)) === undefined));
}

/**
 * Reads the values of the queries. Each metric (name and tag) is fetched once, and only when the connector exposes it.
 */
export async function loadMetricValues(
    service: Pick<ActuatorService, "listMetrics" | "getMetric">,
    queries: MetricQuery[] = metricQueries(),
): Promise<MetricValues> {
    let names: string[];
    try {
        names = (await service.listMetrics()).names ?? [];
    } catch (error) {
        if (error instanceof RestApiError && error.status === 404) return new Map();
        throw error;
    }
    const available = new Set(names);

    const requests = new Map<string, Promise<MetricResponse | "no-match" | undefined>>();
    const fetchMetric = (name: string, tag?: string) => {
        const key = `${name}|${tag ?? ""}`;
        if (!requests.has(key)) {
            requests.set(
                key,
                service
                    .getMetric(name, tag)
                    .catch((error) =>
                        tag && error instanceof RestApiError && error.status === 404 ? "no-match" : undefined,
                    ),
            );
        }
        return requests.get(key)!;
    };

    const values: MetricValues = new Map();
    await Promise.all(
        queries.map(async (query) => {
            if (!available.has(query.name)) {
                values.set(metricKey(query), undefined);
                return;
            }
            const metric = await fetchMetric(query.name, query.tag);
            values.set(metricKey(query), metric === "no-match" ? 0 : statisticOf(metric, query.statistic));
        }),
    );

    return values;
}
