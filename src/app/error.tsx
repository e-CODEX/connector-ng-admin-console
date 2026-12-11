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

import { startTransition, useEffect } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { House, RefreshCw, TriangleAlert } from "lucide-react";

interface RootErrorProps {
    error: Error & { digest?: string };
    reset: () => void;
}

/** Shown when a page fails to render. (The connector being down is handled by the layouts, see `BackendDownScreen`.) */
export default function RootError({ error, reset }: RootErrorProps) {
    const router = useRouter();

    useEffect(() => {
        console.error(error);
    }, [error]);

    const retry = () => {
        // Re-run the server components, then clear the error boundary.
        startTransition(() => {
            router.refresh();
            reset();
        });
    };

    return (
        <div role="alert" className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-6 text-center">
            <div className="relative">
                <div className="absolute inset-0 rounded-full bg-red-500/20 blur-xl" aria-hidden />
                <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
                    <TriangleAlert size={28} strokeWidth={1.75} aria-hidden="true" />
                </div>
            </div>

            <div className="space-y-1.5">
                <h2 className="text-lg font-semibold">Something went wrong</h2>
                <p className="text-sm text-muted">
                    This page could not be displayed. Try again; if the problem persists, check that the connector backend is running.
                </p>
                {error.digest && (
                    <p className="text-xs text-muted">
                        Reference: <span className="font-mono">{error.digest}</span>
                    </p>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="secondary" onPress={retry}>
                    <RefreshCw size={16} aria-hidden="true" />
                    Try again
                </Button>
                <NextLink href="/" className={buttonVariants({ variant: "tertiary" })}>
                    <House size={16} aria-hidden="true" />
                    Back to home
                </NextLink>
            </div>
        </div>
    );
}
