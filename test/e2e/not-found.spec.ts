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

test.describe("not found page", () => {
    test("should_show_the_not_found_page_for_an_unknown_url", async ({ page }) => {
        const response = await page.goto("/admin/does-not-exist");

        expect(response?.status()).toBe(404);
        await expect(page.getByText("Page not found")).toBeVisible();
    });

    test("should_go_back_home_when_the_link_is_clicked", async ({ page }) => {
        await page.goto("/admin/does-not-exist");

        await page.getByRole("link", { name: "Back to home" }).click();

        await expect(page).toHaveURL((url) => url.pathname === "/");
    });
});
