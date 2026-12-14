/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import { Chip } from "@heroui/react";
import { Circle } from "lucide-react";
import type { HealthStatus } from "@/types/global";

export const HEALTH_COLOR: Record<HealthStatus, "success" | "warning" | "danger" | "default"> = {
    UP: "success",
    DEGRADED: "warning",
    DOWN: "danger",
    UNKNOWN: "default",
};

export const HEALTH_LABEL: Record<HealthStatus, string> = {
    UP: "UP",
    DEGRADED: "Out of service",
    DOWN: "DOWN",
    UNKNOWN: "Unknown",
};

export function HealthStatusChip({ status }: { status: HealthStatus }) {
    return (
        <Chip color={HEALTH_COLOR[status]} variant="soft" size="sm" className="shrink-0 px-2 font-bold">
            <Circle className="size-2 fill-current" aria-hidden="true" />
            <Chip.Label>{HEALTH_LABEL[status]}</Chip.Label>
        </Chip>
    );
}
