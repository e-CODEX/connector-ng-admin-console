/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import type { RestApiCall } from "@/lib/rest";
import { RestApiError } from "@/lib/rest/rest-api-error";
import type {
    ActuatorHealthResponse,
    ActuatorProbeResponse,
    AppInfo,
    MetricNamesResponse,
    MetricResponse,
} from "@/types/response/actuator";

const UNREACHABLE = "The connector backend is unreachable.";

async function readHealth<T extends { status: string }>(call: RestApiCall, baseUrl: string, path: string): Promise<T> {
    const body = await call<Partial<T> & { message?: string }>(baseUrl, path, { acceptStatus: [503] });

    if (!body?.status) {
        throw new RestApiError(503, body?.message ?? UNREACHABLE);
    }

    return body as T;
}

export function createActuatorService(baseUrl: string, call: RestApiCall) {
    return {
        async getHealthInfo(): Promise<ActuatorHealthResponse> {
            return readHealth<ActuatorHealthResponse>(call, baseUrl, "actuator/health");
        },
        async getLiveness(): Promise<ActuatorProbeResponse> {
            return readHealth<ActuatorProbeResponse>(call, baseUrl, "actuator/health/liveness");
        },
        async getReadiness(): Promise<ActuatorProbeResponse> {
            return readHealth<ActuatorProbeResponse>(call, baseUrl, "actuator/health/readiness");
        },
        async getAppInfo(): Promise<AppInfo> {
            return call<AppInfo>(baseUrl, "actuator/info");
        },
        async listMetrics(): Promise<MetricNamesResponse> {
            return call<MetricNamesResponse>(baseUrl, "actuator/metrics");
        },
        async getMetric(name: string, tag?: string): Promise<MetricResponse> {
            return call<MetricResponse>(
                baseUrl,
                `actuator/metrics/${encodeURIComponent(name)}`,
                tag ? { params: { tag } } : {},
            );
        },
    };
}

export type ActuatorService = ReturnType<typeof createActuatorService>;
