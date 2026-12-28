import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const routes = JSON.parse(readFileSync("public/routes.json"));
assert.equal(routes.length, 30);
assert.equal(
  new Set(routes.flatMap((r) => r.stops.map((i) => r.path[i].join()))).size,
  200,
);
assert.equal(new Set(routes.map((r) => r.path[0].join())).size, 3);
const gpu = process.argv.includes("--gpu");
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL,
  headless: true,
  args: gpu
    ? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]
    : ["--disable-webgl"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 300));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.setDefaultTimeout(90000);
  const click = async (s) => {
    console.log(s);
    await page.locator(s).first().click();
  };
  for (const [width, height] of gpu
    ? [[1366, 768]]
    : [
        [1440, 900],
        [1920, 1080],
        [1366, 768],
        [390, 844],
      ]) {
    await page.setViewportSize({ width, height });
    await page.goto(process.env.APP_URL || "http://127.0.0.1:4173");
    await page.locator(".atlas canvas").first().waitFor();
    await page.waitForLoadState("networkidle");
    if (gpu) await page.locator("[data-ready=true]").waitFor();
    await page.waitForTimeout(700);
    await page.screenshot({ path: (gpu ? "gpu" : String(width)) + ".png" });
    console.log(
      width,
      await page.locator(".atlas").getAttribute("data-engine"),
    );
    assert.equal(
      await page.locator(".atlas").getAttribute("data-engine"),
      gpu ? "webgl" : "canvas",
    );
  }
  if (gpu) {
    await page.evaluate(() =>
      document
        .querySelector(".maplibregl-canvas")
        .getContext("webgl2")
        .getExtension("WEBGL_lose_context")
        .loseContext(),
    );
    await page.locator(".fleetCanvas").waitFor();
    console.log("Reprise 2D validée");
  } else {
    await click("[title=Rechercher]");
    await page.locator(".search").fill("V-012");
    assert.equal(await page.locator(".card").count(), 1);
    await click(".card");
    assert.match(await page.locator(".info").innerText(), /V-012/);
    await click(".info h2 + button");
    await click("[title=Notifications]");
    const before = await page.locator(".line").count();
    await click(".line");
    await page.screenshot({ path: "risk.png" });
    await click(".info .primary");
    await click("[title=Notifications]");
    assert.equal(await page.locator(".line").count(), before - 1);
    await click(".scenario");
    assert.equal(await page.locator(".line").count(), before);
    await click("nav button");
    await click("[title=Calques]");
    await click(".layers button");
    await click("[title=Calques]");
    await page.locator(".heading select").last().selectOption("0");
    await page.locator(".timeline select").selectOption("8");
    const time = page.locator(".timeline span");
    const start = await time.innerText();
    await click(".play");
    await page.waitForFunction(
      (t) => document.querySelector(".timeline span").innerText !== t,
      start,
    );
    await click(".play");
    await click("[title^=Réinitialiser]");
    assert.equal(await time.innerText(), start);
  }
  assert.deepEqual(errors, []);
  console.log("Vérifications réussies.");
} finally {
  await browser.close();
}
