/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppConfig } from "@/config/config.server";
import { bearerHeader } from "@/lib/rest/bearer-header";
import { isBackendDown } from "@/lib/rest/backend-down";
import { apiKeyHeader } from "@/lib/rest/api-key-header";
import { actuatorAccess } from "@/lib/rest/actuator-access";
import { getCurrentUser } from "@/lib/session";
import { BackendUnavailableError } from "@/lib/rest/backend-down";

/**
 * The actuator is called with the Basic credentials, so the backend cannot check who asks: only the allowed
 * endpoints go through, and the detailed ones only for an administrator. Returns the refusal, or null to go on.
 */
async function checkActuatorAccess(req: NextRequest, path: string[]): Promise<NextResponse | null> {
    const access = actuatorAccess(req.method, path);

    if (access === "public") return null;
    if (access === "denied") return NextResponse.json({ message: "Not found." }, { status: 404 });

    try {
        const user = await getCurrentUser();
        if (!user) return NextResponse.json({ message: "Your session has expired." }, { status: 401 });
        if (!user.roles.includes("ROLE_ADMIN")) return NextResponse.json({ message: "Forbidden." }, { status: 403 });
        return null;
    } catch (error) {
        if (error instanceof BackendUnavailableError) {
            return NextResponse.json({ message: "The connector backend is unreachable." }, { status: 503 });
        }
        throw error;
    }
}

async function proxy(req: NextRequest, path: string[]) {
    const { appMode, apiUrl, basicAuthUser, basicAuthPassword, backendApiKey } = getAppConfig();

    if (path[0] === "actuator") {
        const refusal = await checkActuatorAccess(req, path);
        if (refusal) return refusal;
    }

    const authorization =
        path[0] === "actuator" ? basicHeader(basicAuthUser!, basicAuthPassword!) : await bearerHeader();
    const target = `${apiUrl}/${path.join("/")}${req.nextUrl.search}`;

    let res: Response;
    try {
        res = await fetch(target, {
            method: req.method,
            headers: {
                ...authorization,
                ...apiKeyHeader({ appMode, apiKey: backendApiKey, method: req.method, path }),
                ...(req.headers.get("content-type") ? { "Content-Type": req.headers.get("content-type")! } : {}),
            },
            body: ["GET", "HEAD"].includes(req.method) ? undefined : req.body,
            // @ts-expect-error — duplex required when streaming a request body
            duplex: "half",
            cache: "no-store",
        });
    } catch (error) {
        if (!isBackendDown(error)) throw error;

        const timedOut = error instanceof Error && error.name === "TimeoutError";
        return NextResponse.json(
            {
                message: timedOut
                    ? "The connector backend did not respond in time."
                    : "The connector backend is unreachable.",
            },
            { status: timedOut ? 504 : 503 },
        );
    }

    return new NextResponse(res.body, {
        status: res.status,
        headers: {
            "Content-Type": res.headers.get("Content-Type") ?? "application/json",
            ...(res.headers.get("Content-Disposition")
                ? { "Content-Disposition": res.headers.get("Content-Disposition")! }
                : {}),
        },
    });
}

function basicHeader(user: string, password: string): { Authorization: string } {
    const token = Buffer.from(`${user}:${password}`, "utf-8").toString("base64");
    return { Authorization: `Basic ${token}` };
}

const handler = (req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) =>
    ctx.params.then(({ path }) => proxy(req, path));

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
