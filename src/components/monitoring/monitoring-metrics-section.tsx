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

import type { MetricTileDefinition, MetricValues } from "@/lib/monitoring/metrics";
import type { MetricSample } from "@/lib/monitoring/metric-history";
import { MAX_SAMPLES, trendPoints } from "@/lib/monitoring/metric-history";
import { MetricSparkline } from "@/components/monitoring/metric-sparkline";
import { areMetricsUnavailable, isGroupUnavailable, METRIC_GROUPS, metricKey } from "@/lib/monitoring/metrics";
import { MonitoringMetricTile } from "@/components/monitoring/monitoring-metric-tile";
import { EmptyState } from "@/components/common/empty-state";
import { ChartNoAxesColumn } from "lucide-react";

interface MonitoringMetricsSectionProps {
    values: MetricValues;
    history: MetricSample[];
    intervalSeconds: number;
}

function MetricTile({ tile, values, history }: { tile: MetricTileDefinition; values: MetricValues; history: MetricSample[] }) {
    const current = tile.queries.map((query) => values.get(metricKey(query)));
    const view = tile.view(current);
    // No trend for a metric the connector does not expose: it would say "Collecting…" forever.
    const trend =
        tile.trend && current[0] !== undefined ? (
            <MetricSparkline label={view.label} points={trendPoints(history, tile)} format={tile.trend.format} caption={tile.trend.caption} />
        ) : undefined;

    return <MonitoringMetricTile {...view} trend={trend} />;
}

export function MonitoringMetricsSection({ values, history, intervalSeconds }: MonitoringMetricsSectionProps) {
    if (areMetricsUnavailable(values)) {
        return (
            <EmptyState
                icon={ChartNoAxesColumn}
                text="No metric available"
                description={
                    <>
                        The connector does not expose its metrics. They are exposed when <code className="font-mono text-xs">management.endpoints.web.exposure.include</code>{" "}
                        contains <code className="font-mono text-xs">metrics</code>.
                    </>
                }
                className="py-8"
            />
        );
    }

    return (
        <div className="flex flex-col gap-4">
            {METRIC_GROUPS.map((group) => (
                <section key={group.id} aria-labelledby={`metrics-${group.id}`} className="flex flex-col gap-2">
                    <h3 id={`metrics-${group.id}`} className="text-xs font-semibold uppercase tracking-wider text-muted">
                        {group.title}
                    </h3>
                    {isGroupUnavailable(group, values) ? (
                        <p className="text-sm text-muted">Not exposed by the connector.</p>
                    ) : (
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            {group.tiles.map((tile) => (
                                <MetricTile key={tile.id} tile={tile} values={values} history={history} />
                            ))}
                        </div>
                    )}
                </section>
            ))}
            <p className="text-xs text-muted">
                Trends since the page was opened: one point every {intervalSeconds} seconds, up to the last {Math.round((MAX_SAMPLES * intervalSeconds) / 60)} minutes.
            </p>
        </div>
    );
}
