/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

export type ActuatorStatus = string;

export interface ActuatorHealthResponse {
    status: ActuatorStatus;
    groups?: string[];
    components?: Record<string, HealthComponent>;
}

export interface HealthComponent {
    status: ActuatorStatus;
    details?: Record<string, unknown>;
    components?: Record<string, HealthComponent>;
}

export interface ActuatorProbeResponse {
    status: ActuatorStatus;
}

export interface MetricNamesResponse {
    names: string[];
}

export type MetricStatistic = "VALUE" | "COUNT" | "TOTAL" | "TOTAL_TIME" | "MAX" | "ACTIVE_TASKS" | "DURATION";

export interface MetricResponse {
    name: string;
    description?: string;
    baseUnit?: string | null;
    measurements: Array<{ statistic: MetricStatistic; value: number }>;
    availableTags?: Array<{ tag: string; values: string[] }>;
}

export interface AppBuildInfo {
    readonly artifact: string;
    readonly name: string;
    readonly group: string;
    readonly version: string;
    readonly time: string;
}

export interface AppInfo {
    readonly build?: AppBuildInfo;
}
