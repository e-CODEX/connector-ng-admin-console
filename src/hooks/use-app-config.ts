/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import { useContext } from "react";
import { AppConfigContext } from "@/app/providers";
import type { PublicAppConfig } from "@/config/config";

export function useAppConfig(): PublicAppConfig {
    const config = useContext(AppConfigContext);

    if (!config) {
        throw new Error("useAppConfig must be used within the AppConfig");
    }

    return config;
}
