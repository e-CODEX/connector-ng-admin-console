/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import type { TrendPoint } from "@/lib/monitoring/metric-history";
import { describeTrend } from "@/lib/monitoring/metric-history";

interface MetricSparklineProps {
    label: string;
    points: TrendPoint[];
    format: (value: number | undefined) => string;
    caption?: string;
}

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

interface SparklineTooltipProps {
    active?: boolean;
    payload?: ReadonlyArray<{ payload?: TrendPoint }>;
    format: (value: number | undefined) => string;
}

function SparklineTooltip({ active, payload, format }: SparklineTooltipProps) {
    const point = payload?.[0]?.payload;
    if (!active || !point || point.value === undefined) return null;

    return (
        <div className="rounded-md bg-overlay px-2 py-1 text-xs text-overlay-foreground shadow-md">
            <span className="font-semibold tabular-nums">{format(point.value)}</span>
            <span className="ml-2 text-muted tabular-nums">{timeFormat.format(point.time)}</span>
        </div>
    );
}

/** A small trend chart under a metric tile: one series, no axes, a crosshair with the value and the time. */
export function MetricSparkline({ label, points, format, caption }: MetricSparklineProps) {
    const defined = points.filter((point) => point.value !== undefined).length;

    return (
        <div className="mt-auto pt-1">
            {defined < 2 ? (
                <p className="flex h-10 items-center text-xs text-muted">Collecting…</p>
            ) : (
                <div role="img" aria-label={describeTrend(label, points, format)} className="h-10">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={points} margin={{ top: 4, right: 4, bottom: 2, left: 4 }}>
                            <YAxis hide domain={[0, "auto"]} />
                            <Tooltip
                                cursor={{ stroke: "var(--separator)", strokeWidth: 1 }}
                                isAnimationActive={false}
                                content={(props) => <SparklineTooltip active={props.active} payload={props.payload as SparklineTooltipProps["payload"]} format={format} />}
                            />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke="var(--accent)"
                                strokeWidth={2}
                                fill="var(--accent)"
                                fillOpacity={0.12}
                                dot={false}
                                activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2, fill: "var(--accent)" }}
                                isAnimationActive={false}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
            {caption && <p className="text-[11px] text-muted">{caption}</p>}
        </div>
    );
}
