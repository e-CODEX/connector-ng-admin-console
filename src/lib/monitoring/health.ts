/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import type { HealthStatus } from "@/types/global";
import type { ActuatorStatus, HealthComponent } from "@/types/response/actuator";
import { formatBytes } from "@/utils";

/** Maps an actuator status to the app's: `OUT_OF_SERVICE` reads as degraded, anything unexpected as unknown. */
export function toHealthStatus(status: ActuatorStatus | undefined): HealthStatus {
    switch (status) {
        case "UP":
        case "DOWN":
        case "UNKNOWN":
            return status;
        case "OUT_OF_SERVICE":
        case "DEGRADED":
            return "DEGRADED";
        default:
            return "UNKNOWN";
    }
}

const PROBE_COMPONENTS = new Set(["livenessState", "readinessState"]);

const COMPONENT_ORDER = ["db", "databasePool", "jms", "storage", "diskSpace", "ping"];

const COMPONENT_TITLES: Record<string, string> = {
    db: "Database",
    databasePool: "Database pool",
    jms: "JMS broker",
    storage: "File storage",
    diskSpace: "Disk space",
    ping: "Ping",
};

/** Components that are reported but never make the connector DOWN. */
const INFORMATIONAL_COMPONENTS = new Set(["databasePool"]);

const BYTE_KEY = /^(total|free|threshold)$|bytes$|size$/i;

export interface HealthDetail {
    label: string;
    value: string;
}

export interface HealthComponentView {
    name: string;
    title: string;
    status: HealthStatus;
    details: HealthDetail[];
    informational: boolean;
}

/** "validationQuery" -> "Validation query", "xaConnectionFactory" -> "Xa connection factory". */
export function humanize(key: string): string {
    const words = key
        .replace(/[_-]+/g, " ")
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .trim()
        .toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Display value of one detail, or `null` when it cannot be shown as text (objects, lists). */
export function formatDetailValue(key: string, value: unknown): string | null {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "number") return BYTE_KEY.test(key) ? formatBytes(value) : value.toLocaleString("en-GB");
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (typeof value === "string") return value;
    return null;
}

function detailsOf(details: Record<string, unknown> | undefined, prefix = ""): HealthDetail[] {
    return Object.entries(details ?? {}).flatMap(([key, value]) => {
        const formatted = formatDetailValue(key, value);
        return formatted === null ? [] : [{ label: prefix + humanize(key), value: formatted }];
    });
}

function toView(name: string, component: HealthComponent): HealthComponentView {
    const nested = Object.entries(component.components ?? {});
    // A single nested component (e.g. jms > xaConnectionFactory) is just where the details live: show them directly.
    const nestedDetails =
        nested.length === 1
            ? detailsOf(nested[0][1].details)
            : nested.flatMap(([nestedName, child]) => [
                  { label: humanize(nestedName), value: toHealthStatus(child.status) },
                  ...detailsOf(child.details, `${humanize(nestedName)} · `),
              ]);

    return {
        name,
        title: COMPONENT_TITLES[name] ?? humanize(name),
        status: toHealthStatus(component.status),
        details: [...detailsOf(component.details), ...nestedDetails],
        informational: INFORMATIONAL_COMPONENTS.has(name),
    };
}

/** The health components to show, known ones first, without the probes. */
export function healthComponentViews(components: Record<string, HealthComponent> | undefined): HealthComponentView[] {
    const rank = (name: string) => {
        const index = COMPONENT_ORDER.indexOf(name);
        return index === -1 ? COMPONENT_ORDER.length : index;
    };

    return Object.entries(components ?? {})
        .filter(([name]) => !PROBE_COMPONENTS.has(name))
        .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
        .map(([name, component]) => toView(name, component));
}
