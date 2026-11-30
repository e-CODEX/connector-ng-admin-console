/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import type { AppMode } from "@/types/global";

export const API_KEY_HEADER = "X-Api-Key";

const API_KEY_ENDPOINTS = new Set(["POST api/v1/messages/outbound", "POST api/v1/messages/evidence-trigger"]);

interface ApiKeyHeaderArgs {
    appMode: AppMode;
    apiKey: string | undefined;
    method: string;
    path: string[];
}

export function apiKeyHeader({ appMode, apiKey, method, path }: ApiKeyHeaderArgs): Record<string, string> {
    if (
        appMode !== "TESTING_CONSOLE" ||
        !apiKey ||
        !API_KEY_ENDPOINTS.has(`${method.toUpperCase()} ${path.join("/")}`)
    ) {
        return {};
    }
    return { [API_KEY_HEADER]: apiKey };
}
