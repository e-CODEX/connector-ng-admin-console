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
import { Box, Cloud, Database, Gauge, HardDrive, HeartPulse, MessagesSquare } from "lucide-react";
import type { HealthComponent } from "@/types/response/actuator";
import { healthComponentViews } from "@/lib/monitoring/health";
import { HealthCard } from "@/components/monitoring/health-card";
import { EmptyState } from "@/components/common/empty-state";

const ICONS: Record<string, LucideIcon> = {
    db: Database,
    databasePool: Gauge,
    jms: MessagesSquare,
    storage: Cloud,
    diskSpace: HardDrive,
    ping: HeartPulse,
};

export function MonitoringComponentsSection({ components }: { components: Record<string, HealthComponent> | undefined }) {
    const views = healthComponentViews(components);

    if (views.length === 0) {
        return <EmptyState text="No component reported" description="The connector does not report the health of its components." className="py-8" />;
    }

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {views.map((view) => {
                const Icon = ICONS[view.name] ?? Box;
                return (
                    <HealthCard
                        key={view.name}
                        title={view.title}
                        icon={<Icon className="size-4 shrink-0" aria-hidden="true" />}
                        status={view.status}
                        details={view.details}
                        note={view.informational ? "For information: it never makes the connector down." : undefined}
                    />
                );
            })}
        </div>
    );
}
