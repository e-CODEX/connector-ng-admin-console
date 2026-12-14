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
import { Card } from "@heroui/react";
import type { HealthStatus } from "@/types/global";
import type { HealthDetail } from "@/lib/monitoring/health";
import { HealthStatusChip } from "@/components/monitoring/health-status-chip";

export interface HealthCardProps {
    title: string;
    icon?: ReactNode;
    status: HealthStatus;
    details?: HealthDetail[];
    note?: string;
}

export function HealthCard({ title, icon, status, details = [], note }: HealthCardProps) {
    return (
        <Card>
            <Card.Header className="flex-row items-center justify-between gap-2">
                <Card.Title className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                    {icon}
                    <span className="truncate">{title}</span>
                </Card.Title>
                <HealthStatusChip status={status} />
            </Card.Header>

            {(details.length > 0 || note) && (
                <Card.Content className="flex flex-col gap-1 text-sm">
                    {details.length > 0 && (
                        <dl className="flex flex-col gap-1">
                            {details.map((detail) => (
                                <div key={detail.label} className="flex justify-between gap-3">
                                    <dt className="shrink-0 text-muted">{detail.label}</dt>
                                    <dd className="min-w-0 truncate text-right" title={detail.value}>
                                        {detail.value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {note && <p className="text-xs text-muted">{note}</p>}
                </Card.Content>
            )}
        </Card>
    );
}
