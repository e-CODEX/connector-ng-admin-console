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

import { useRef, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/common/header/page-header";
import { PageHeaderButton } from "@/components/common/header/page-header-button";
import { DashboardSectionBox } from "@/components/dashboard/dashboard-section-box";
import { useActuatorService } from "@/hooks/use-http-service";
import { usePolledFetch } from "@/hooks/pooled-fetch";
import { loadMetricValues } from "@/lib/monitoring/metrics";
import type { MetricSample } from "@/lib/monitoring/metric-history";
import { appendSample } from "@/lib/monitoring/metric-history";
import type { MonitoringStatus } from "@/components/monitoring/monitoring-status-section";
import { MonitoringStatusSection } from "@/components/monitoring/monitoring-status-section";
import { MonitoringComponentsSection } from "@/components/monitoring/monitoring-components-section";
import { MonitoringMetricsSection } from "@/components/monitoring/monitoring-metrics-section";
import { MonitoringBuildSection } from "@/components/monitoring/monitoring-build-section";
import { SectionState } from "@/components/monitoring/section-state";

const REFRESH_INTERVAL = 30_000;
const BUILD_REFRESH_INTERVAL = 60 * 60_000;

const statusOf = (result: PromiseSettledResult<{ status: string }>) => (result.status === "fulfilled" ? result.value.status : undefined);

export default function MonitoringPage() {
    const actuatorService = useActuatorService();
    const [refreshToken, setRefreshToken] = useState(0);

    const health = usePolledFetch(() => actuatorService.getHealthInfo(), REFRESH_INTERVAL, [refreshToken]);
    const probes = usePolledFetch(
        async (): Promise<Omit<MonitoringStatus, "overall">> => {
            const [liveness, readiness] = await Promise.allSettled([actuatorService.getLiveness(), actuatorService.getReadiness()]);
            return { liveness: statusOf(liveness), readiness: statusOf(readiness) };
        },
        REFRESH_INTERVAL,
        [refreshToken],
    );
    // Kept while the page is open, for the trends: the actuator only gives the current values.
    const metricHistory = useRef<MetricSample[]>([]);
    const metrics = usePolledFetch(
        async () => {
            const values = await loadMetricValues(actuatorService);
            metricHistory.current = appendSample(metricHistory.current, { time: Date.now(), values });
            return { values, history: metricHistory.current };
        },
        REFRESH_INTERVAL,
        [refreshToken],
    );
    const info = usePolledFetch(() => actuatorService.getAppInfo(), BUILD_REFRESH_INTERVAL, [refreshToken]);

    const status: MonitoringStatus = { overall: health.data?.status, ...probes.data };
    const statusLoading = (health.loading && !health.data) || (probes.loading && !probes.data);

    return (
        <div className="flex flex-col gap-3">
            <PageHeader icon={Activity} title="Monitoring" subtitle="Health, probes and metrics of the connector, refreshed every 30 seconds">
                <PageHeaderButton variant="secondary" icon={RefreshCw} tooltip="Refresh now" aria-label="Refresh now" onPress={() => setRefreshToken((token) => token + 1)} />
            </PageHeader>

            <DashboardSectionBox title="Status" subtitle="Overall health, and the probes used by an orchestrator">
                <SectionState result={{ ...probes, data: statusLoading ? null : status, loading: statusLoading, error: null }} errorTitle="Could not load the status">
                    {(current) => <MonitoringStatusSection status={current} />}
                </SectionState>
            </DashboardSectionBox>

            <DashboardSectionBox title="Components" subtitle="Health of each component the connector depends on">
                <SectionState result={health} errorTitle="Could not load the health of the components">
                    {(data) => <MonitoringComponentsSection components={data.components} />}
                </SectionState>
            </DashboardSectionBox>

            <DashboardSectionBox title="Metrics" subtitle="JVM, database pool, HTTP requests and logging">
                <SectionState result={metrics} errorTitle="Could not load the metrics">
                    {({ values, history }) => <MonitoringMetricsSection values={values} history={history} intervalSeconds={REFRESH_INTERVAL / 1000} />}
                </SectionState>
            </DashboardSectionBox>

            <DashboardSectionBox title="Build" subtitle="Version of the connector backend">
                <SectionState result={info} errorTitle="Could not load the build information">
                    {(data) => <MonitoringBuildSection info={data} />}
                </SectionState>
            </DashboardSectionBox>
        </div>
    );
}
