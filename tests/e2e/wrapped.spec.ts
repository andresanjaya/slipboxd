import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PNG } from "pngjs";

test("Wrapped imports a diary, preserves the year on language switch and exports the selected ticket", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", message => { if (message.text().includes("hydrated")) errors.push(message.text()); });
  await page.addInitScript(() => localStorage.setItem("slipboxd-language", "id"));
  await page.route("**/api/tmdb", route => route.fulfill({ status: 503, json: {} }));
  const portrait = new PNG({ width: 1, height: 1 });
  portrait.data.set([53, 187, 120, 255]);
  await page.route("https://image.tmdb.org/t/p/w185/**", route => route.request().url().endsWith("/cHW4xmQaHkoXIg5TZ0om6XyHuSJ.jpg")
    ? route.fulfill({ contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: PNG.sync.write(portrait) })
    : route.fulfill({ status: 404 }));
  await page.goto("/wrapped");
  const artwork = page.getByTestId("wrapped-artwork");
  await expect(artwork).toHaveAccessibleName(/Contoh diary/);
  await page.screenshot({ path: info.outputPath("wrapped-studio.png"), fullPage: true });
  await page.getByRole("button", { name: "Tiket berikutnya" }).click();
  await expect(artwork).toHaveAccessibleName(/Waktu nonton.*perkiraan menit/);
  await expect(artwork.locator("circle")).toHaveCount(0);
  await expect(artwork).not.toContainText("TMDB");
  await page.getByRole("button", { name: "Genre utama" }).click();
  await expect(artwork.locator("[data-genre-hero] svg")).toHaveCount(1);
  await page.getByRole("button", { name: "Genre pilihanmu" }).click();
  const genres = artwork.locator("[data-rank]");
  await expect(genres).toHaveCount(5);
  await expect(artwork.locator("[data-wrapped-portrait-frame]")).not.toHaveAttribute("transform", /rotate/);
  expect(await genres.evaluateAll(rows => rows.every(row => {
    const line = (row.querySelector("path") as SVGGraphicsElement).getBBox().y;
    const inset = row.querySelector("g[transform]") as SVGGraphicsElement;
    const svg = inset.querySelector("svg")!;
    const box = svg.getBBox(), matrix = inset.transform.baseVal.consolidate()!.matrix;
    return matrix.f + box.y * matrix.d > line && matrix.f + (box.y + box.height) * matrix.d < line + 39;
  }))).toBe(true);
  const characterKinds = await genres.locator("[data-genre-character]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-genre-character")));
  expect(new Set(characterKinds).size).toBe(5);
  const genreDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh PNG" }).click();
  const genrePath = info.outputPath("wrapped-genres.png");
  await (await genreDownload).saveAs(genrePath);
  const genrePng = PNG.sync.read(await readFile(genrePath));
  expect([genrePng.width, genrePng.height]).toEqual([1080, 1920]);
  await page.getByRole("button", { name: "Kredit sutradara" }).click();
  await expect(artwork.locator("[data-rank]")).toHaveCount(5);
  await expect(artwork.locator('[data-director-photo="hero"]')).toBeAttached();
  await expect(artwork.locator('[data-director-photo="rank"]')).toHaveCount(1);
  const directorDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh PNG" }).click();
  const directorPath = info.outputPath("wrapped-director.png");
  await (await directorDownload).saveAs(directorPath);
  const directorPng = PNG.sync.read(await readFile(directorPath));
  const center = (228 * 3 * directorPng.width + 263 * 3) * 4;
  expect([...directorPng.data.subarray(center, center + 4)]).toEqual([53, 187, 120, 255]);
  await page.getByRole("button", { name: "Rating tertinggi" }).click();
  await expect(artwork.locator('[data-column="left"]')).toHaveCount(5);
  await expect(artwork.locator('[data-column="right"]')).toHaveCount(5);
  await page.screenshot({ path: info.outputPath("wrapped-ratings.png"), fullPage: true });
  await page.getByRole("button", { name: "Impor diary saya" }).click();
  await expect(page).toHaveURL(/\/wrapped$/);
  await page.getByLabel("Pilih diary.csv").setInputFiles({ name: "diary.csv", mimeType: "text/csv", buffer: Buffer.from(
    "Name,Year,Watched Date,Rating,Rewatch\nFilm A,2001,2025-01-02,4,\nFilm A,2001,2025-02-02,5,Yes\nFilm B,2002,2025-02-03,4,\n" + "W".repeat(72) + ",2010,2024-02-03,,"
  ) });
  await expect(page).toHaveURL(/\/wrapped$/);
  await expect(page.locator("#wrapped-import")).toHaveCount(0);
  await expect(artwork).toHaveAccessibleName(/2\. film unik\. sesi nonton 3/);
  await page.getByLabel("Tahun diary").selectOption("2024");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByLabel("Diary year")).toHaveValue("2024");
  await page.getByRole("button", { name: /First diary entry/ }).click();
  expect(await artwork.locator("text").evaluateAll(nodes => nodes.every(node => {
    const box = (node as SVGTextElement).getBBox();
    return box.x >= 0 && box.x + box.width <= 360;
  }))).toBe(true);
  await page.getByRole("button", { name: /Year in review/ }).click();
  await expect(artwork.locator("[data-summary-fact]")).toHaveCount(4);
  await expect(artwork).toHaveAccessibleName(/2024.*unique film 1/);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("slipboxd-wrapped-2024-summary-en.png");
  const output = info.outputPath("wrapped-summary.png");
  await file.saveAs(output);
  const png = PNG.sync.read(await readFile(output));
  expect([png.width, png.height]).toEqual([1080, 1920]);
  expect(png.data[(png.width * 1300 + 400) * 4 + 3]).toBe(255);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("Wrapped loads a public diary without leaving the page", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("slipboxd-language", "en"));
  await page.route("**/api/tmdb", route => route.fulfill({ status: 503, json: {} }));
  await page.route("**/api/rss?username=example", route => route.fulfill({ json: {
    username: "example", source: "rss", skipped: 0, duplicates: 0,
    entries: [{ source: "rss", filmKey: "sample", title: "Example Film", watchedDate: "2025-01-14" }],
  } }));
  await page.goto("/wrapped");
  await page.getByRole("button", { name: "Import my diary" }).click();
  await page.getByRole("tab", { name: "Letterboxd username" }).click();
  await page.getByLabel("Letterboxd username").fill("example");
  await page.getByRole("button", { name: "Load latest activity" }).click();
  await expect(page.getByTestId("wrapped-artwork")).toHaveAccessibleName(/Recent activity/);
  await expect(page).toHaveURL(/\/wrapped$/);
});

test("Wrapped exports director credits with the upright lens when photos fail", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("slipboxd-language", "en"));
  await page.route("https://image.tmdb.org/t/p/w185/**", route => route.fulfill({ status: 404 }));
  await page.goto("/wrapped");
  await page.getByRole("button", { name: "Director credits" }).click();
  await expect(page.getByTestId("wrapped-artwork").locator("[data-director-fallback]")).toBeAttached();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  expect((await download).suggestedFilename()).toMatch(/directors-en\.png$/);
});
