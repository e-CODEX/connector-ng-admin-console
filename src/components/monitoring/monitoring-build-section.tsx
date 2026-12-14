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

import { Chip } from "@heroui/react";
import type { AppInfo } from "@/types/response/actuator";
import { formatBuildTime, splitVersion } from "@/components/common/app/app-info-view";
import { ConfigurationDetailList, ConfigurationDetailRow } from "@/components/configuration/configuration-detail-row";

export function MonitoringBuildSection({ info }: { info: AppInfo }) {
    const build = info.build;

    if (!build) {
        return <p className="text-sm text-muted">The connector does not report its build information.</p>;
    }

    const version = splitVersion(build.version);

    return (
        <ConfigurationDetailList>
            <ConfigurationDetailRow label="Name">{build.name}</ConfigurationDetailRow>
            <ConfigurationDetailRow label="Version">
                <span className="inline-flex items-center gap-2">
                    <span className="font-mono">{version.base}</span>
                    {version.isSnapshot && (
                        <Chip color="warning" variant="soft" size="sm">
                            <Chip.Label>SNAPSHOT</Chip.Label>
                        </Chip>
                    )}
                </span>
            </ConfigurationDetailRow>
            <ConfigurationDetailRow label="Artifact">
                <span className="font-mono">{build.group ? `${build.group}:${build.artifact}` : build.artifact}</span>
            </ConfigurationDetailRow>
            <ConfigurationDetailRow label="Built">{build.time ? `${formatBuildTime(build.time)} UTC` : undefined}</ConfigurationDetailRow>
        </ConfigurationDetailList>
    );
}
