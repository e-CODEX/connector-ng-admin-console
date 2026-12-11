/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import NextLink from "next/link";
import { buttonVariants } from "@heroui/styles";
import { FileQuestion, House } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";

export default function NotFound() {
    return (
        <EmptyState
            icon={FileQuestion}
            text="Page not found"
            description="The page you are looking for does not exist or has been moved."
            className="min-h-[50vh]"
            action={
                <NextLink href="/" className={buttonVariants({ variant: "secondary" })}>
                    <House size={16} aria-hidden="true" />
                    Back to home
                </NextLink>
            }
        />
    );
}
