/*
 * Copyright 2026 European Union Agency for the Operational Management of Large-Scale IT Systems
 * in the Area of Freedom, Security and Justice (eu-LISA)
 *
 * Licensed under the EUPL, Version 1.2 or – as soon they will be approved by the
 * European Commission - subsequent versions of the EUPL (the "Licence");
 * You may not use this work except in compliance with the Licence.
 * You may obtain a copy at: https://joinup.ec.europa.eu/software/page/eupl
 */

import { expect, test } from "@playwright/test";
import { isApiCall } from "./support/routes";

const PAGE_URL = "/admin/monitoring";
const HEALTH_URL = (url: URL) => url.pathname === "/api/backend/actuator/health";

test.describe("monitoring page", () => {
    test("should_show_the_status_the_components_the_metrics_and_the_build", async ({ page }) => {
        await page.goto(PAGE_URL);

        await expect(page.getByRole("heading", { name: "Monitoring", level: 1 })).toBeVisible();
        await expect(page.getByText("Overall health")).toBeVisible();
        await expect(page.getByText("Readiness", { exact: true })).toBeVisible();

        // Components: the known ones with their details, the probes not repeated as components.
        await expect(page.getByText("PostgreSQL")).toBeVisible();
        await expect(page.getByText("Database pool", { exact: true })).toBeVisible();
        await expect(page.getByText("ActiveMQ")).toBeVisible();
        await expect(page.getByText("connector-e2e")).toBeVisible();
        await expect(page.getByText("Liveness state")).toHaveCount(0);

        // Metrics, including a tag that matches nothing (no server error counted yet).
        await expect(page.getByText("256 MB")).toBeVisible();
        await expect(page.getByText("of 1 GB (25 %)")).toBeVisible();
        await expect(page.getByText("3 h 25 min")).toBeVisible();
        await expect(page.getByText("1,500")).toBeVisible();
        await expect(page.getByText("20 ms")).toBeVisible();

        await expect(page.getByText("e-CODEX Connector (mock)")).toBeVisible();
    });

    test("should_draw_the_trends_once_two_values_were_read", async ({ page }) => {
        await page.goto(PAGE_URL);
        await expect(page.getByText("256 MB")).toBeVisible();
        await expect(page.getByText("Collecting…").first()).toBeVisible();

        // A refresh reads the metrics again: a second value, so the trend of a gauge.
        const refresh = page.getByRole("button", { name: "Refresh now" }).first();
        await refresh.click();
        await expect(page.getByRole("img", { name: /^Heap memory over the last 1 min: from 256 MB to 256 MB/ })).toBeVisible();

        // A rate needs two intervals, so a third value.
        await refresh.click();
        await expect(page.getByRole("img", { name: /^Requests over the last 1 min: .* now 0\.0 \/ min/ })).toBeVisible();
    });

    test("should_show_the_components_reported_down", async ({ page }) => {
        await page.route(HEALTH_URL, (route) =>
            isApiCall(route)
                ? route.fulfill({
                      status: 503,
                      json: { status: "DOWN", components: { db: { status: "DOWN", details: { error: "Connection refused" } } } },
                  })
                : route.fallback(),
        );

        await page.goto(PAGE_URL);

        await expect(page.getByText("Connection refused")).toBeVisible();
        await expect(page.getByText("Could not load the health of the components")).toHaveCount(0);
    });

    test("should_show_a_retry_when_the_health_cannot_be_loaded", async ({ page }) => {
        let fail = true;
        await page.route(HEALTH_URL, (route) =>
            !isApiCall(route) || !fail
                ? route.fallback()
                : route.fulfill({ status: 503, json: { message: "The connector backend is unreachable." } }),
        );

        await page.goto(PAGE_URL);
        await expect(page.getByText("Could not load the health of the components")).toBeVisible();

        fail = false;
        await page.getByRole("button", { name: "Try again" }).click();

        await expect(page.getByText("PostgreSQL")).toBeVisible();
    });

    test("should_tell_when_the_connector_does_not_expose_its_metrics", async ({ page }) => {
        await page.route(
            (url) => url.pathname === "/api/backend/actuator/metrics",
            (route) => (isApiCall(route) ? route.fulfill({ status: 404, json: { message: "Not Found" } }) : route.fallback()),
        );

        await page.goto(PAGE_URL);

        await expect(page.getByText("No metric available")).toBeVisible();
        await expect(page.getByText("Could not load the metrics")).toHaveCount(0);
        await expect(page.getByText("PostgreSQL")).toBeVisible();
    });

    test("should_be_reachable_from_the_navbar", async ({ page }) => {
        await page.setViewportSize({ width: 1600, height: 900 });
        await page.goto("/");

        await page.getByRole("link", { name: "Monitoring" }).click();

        await expect(page).toHaveURL(/\/admin\/monitoring$/);
    });
});

test.describe("dashboard", () => {
    test("should_no_longer_show_the_connector_health", async ({ page }) => {
        await page.goto("/");

        await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();
        await expect(page.getByText("Connector Health")).toHaveCount(0);
    });
});

test.describe("actuator access", () => {
    test("should_only_forward_the_allowed_actuator_endpoints", async ({ request }) => {
        expect((await request.get("/api/backend/actuator/health")).status()).toBe(200);
        expect((await request.get("/api/backend/actuator/metrics/jvm.threads.live")).status()).toBe(200);

        expect((await request.get("/api/backend/actuator/env")).status()).toBe(404);
        expect((await request.get("/api/backend/actuator/prometheus")).status()).toBe(404);
        expect((await request.post("/api/backend/actuator/health")).status()).toBe(404);
    });

    test.describe("without a session", () => {
        test.use({ storageState: { cookies: [], origins: [] } });

        test("should_only_give_the_readiness_and_the_build_info", async ({ request }) => {
            const readiness = await request.get("/api/backend/actuator/health/readiness");
            expect(readiness.status()).toBe(200);
            expect(await readiness.json()).toEqual({ status: "UP" });
            expect((await request.get("/api/backend/actuator/info")).status()).toBe(200);

            expect((await request.get("/api/backend/actuator/health")).status()).toBe(401);
            expect((await request.get("/api/backend/actuator/health/liveness")).status()).toBe(401);
            expect((await request.get("/api/backend/actuator/metrics")).status()).toBe(401);
        });
    });
});
