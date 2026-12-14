/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import type { ReactNode } from "react";
import type { MetricTileView, MetricTone } from "@/lib/monitoring/metrics";

const TONE_TEXT: Record<MetricTone, string> = {
    default: "text-foreground",
    warning: "text-warning",
    danger: "text-danger",
};

const TONE_BAR: Record<MetricTone, string> = {
    default: "bg-accent",
    warning: "bg-warning",
    danger: "bg-danger",
};

export function MonitoringMetricTile({ label, value, hint, ratio, tone, trend }: MetricTileView & { trend?: ReactNode }) {
    return (
        <div className="flex flex-col gap-1 rounded-large bg-default-100 px-4 py-3">
            <p className="text-xs text-muted">{label}</p>
            <p className={`text-xl font-semibold tabular-nums ${TONE_TEXT[tone]}`}>{value}</p>
            {ratio !== undefined && (
                <div
                    className="h-1.5 overflow-hidden rounded-full bg-default-200"
                    role="meter"
                    aria-label={label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(Math.min(Math.max(ratio, 0), 1) * 100)}
                >
                    <div className={`h-full rounded-full ${TONE_BAR[tone]}`} style={{ width: `${Math.min(Math.max(ratio, 0), 1) * 100}%` }} />
                </div>
            )}
            {hint && <p className="text-xs text-muted">{hint}</p>}
            {trend}
        </div>
    );
}
