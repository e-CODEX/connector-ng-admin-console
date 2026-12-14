/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

/**
 * Who may call an actuator endpoint through the backend proxy, which adds the Basic credentials:
 * - `public`: also without a session (the footer shows them, on the login page too). No details.
 * - `admin`: signed-in administrators only (health details, metrics).
 * - `denied`: everything else (other actuator endpoints, any write).
 */
export type ActuatorAccess = "public" | "admin" | "denied";

const PUBLIC_PATHS = new Set(["actuator/health/readiness", "actuator/info"]);

const ADMIN_PATHS = [
    /^actuator\/health$/,
    /^actuator\/health\/liveness$/,
    /^actuator\/metrics$/,
    // A metric name; not "." or "..", which the URL would resolve to another endpoint.
    /^actuator\/metrics\/(?!\.+$)[\w.-]+$/,
];

export function actuatorAccess(method: string, path: string[]): ActuatorAccess {
    if (method.toUpperCase() !== "GET") return "denied";

    const joined = path.join("/");
    if (PUBLIC_PATHS.has(joined)) return "public";
    if (ADMIN_PATHS.some((pattern) => pattern.test(joined))) return "admin";
    return "denied";
}
