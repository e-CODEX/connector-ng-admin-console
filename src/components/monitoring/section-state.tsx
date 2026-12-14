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
import type { PolledFetchResult } from "@/hooks/pooled-fetch";
import { SpinnerView } from "@/components/common/spinner-view";
import { LoadErrorState } from "@/components/common/load-error-state";

interface SectionStateProps<T> {
    result: PolledFetchResult<T>;
    errorTitle: string;
    children: (data: T) => ReactNode;
}

/** Loading and error states of one monitoring section; keeps the last values (with a notice) when a refresh fails. */
export function SectionState<T>({ result, errorTitle, children }: SectionStateProps<T>) {
    const { data, loading, error, refresh } = result;

    if (data === null) {
        if (error && !loading) {
            return <LoadErrorState title={errorTitle} onRetry={refresh} className="min-h-48" />;
        }
        return <SpinnerView className="min-h-48" />;
    }

    return (
        <div className="flex flex-col gap-2">
            {error && (
                <p role="status" className="text-sm text-danger">
                    Could not refresh: showing the last values.
                </p>
            )}
            {children(data)}
        </div>
    );
}
