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

import type { LucideIcon } from "lucide-react";
import { Activity, HeartPulse, ShieldCheck } from "lucide-react";
import { Card } from "@heroui/react";
import type { HealthStatus } from "@/types/global";
import { toHealthStatus } from "@/lib/monitoring/health";
import { HealthStatusChip } from "@/components/monitoring/health-status-chip";

export interface MonitoringStatus {
    overall?: string;
    liveness?: string;
    readiness?: string;
}

interface StatusTileProps {
    icon: LucideIcon;
    title: string;
    description: string;
    status: string | undefined;
}

function StatusTile({ icon: Icon, title, description, status }: StatusTileProps) {
    const healthStatus: HealthStatus = status === undefined ? "UNKNOWN" : toHealthStatus(status);

    return (
        <Card>
            <Card.Header className="flex-row items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                    <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                        <Card.Title className="text-sm font-semibold">{title}</Card.Title>
                        <Card.Description className="text-xs">{status === undefined ? "No answer from the connector" : description}</Card.Description>
                    </div>
                </div>
                <HealthStatusChip status={healthStatus} />
            </Card.Header>
        </Card>
    );
}

export function MonitoringStatusSection({ status }: { status: MonitoringStatus }) {
    return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <StatusTile icon={Activity} title="Overall health" description="Combined status of all the components" status={status.overall} />
            <StatusTile icon={HeartPulse} title="Liveness" description="The connector runs" status={status.liveness} />
            <StatusTile icon={ShieldCheck} title="Readiness" description="The connector can serve: database, broker and file storage reachable" status={status.readiness} />
        </div>
    );
}
