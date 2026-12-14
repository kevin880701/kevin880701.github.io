import fs from "fs";
import path from "path";
import { chromium } from "playwright";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
const OUT_DIR = path.join(process.cwd(), "e2e-output");
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

const viewports = [
	{ name: "mobile-320", width: 320, height: 800 },
	{ name: "mobile-390", width: 390, height: 844 },
	{ name: "tablet-768", width: 768, height: 1024 },
	{ name: "desktop-1440", width: 1440, height: 900 },
];

const routes = [
	"/zh-TW",
	"/en",
	"/zh-TW/experience",
	"/zh-TW/projects",
	"/en/projects",
	"/zh-TW/project/tcm-smart-patrol",
	"/en/project/tcm-smart-patrol",
	"/zh-TW/about",
	"/zh-TW/contact",
];

const errors = [];
const browser = await chromium.launch();

try {
	for (const vp of viewports) {
		const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
		const page = await context.newPage();

		const consoleErrors = [];
		page.on("console", (msg) => {
			if (msg.type() === "error" && !msg.text().includes("UNSAFE_componentWillMount")) {
				consoleErrors.push(msg.text());
			}
		});
		page.on("pageerror", (err) => consoleErrors.push(err.message));

		for (const route of routes) {
			await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle", timeout: 30000 });
			await page.waitForTimeout(300);

			const metrics = await page.evaluate(() => {
				const docEl = document.documentElement;
				const brokenImages = Array.from(document.querySelectorAll("img"))
					.filter((img) => !img.complete || img.naturalWidth === 0)
					.map((img) => img.getAttribute("src"));
				const projectCards = document.querySelectorAll(".all-projects-project").length;
				return {
					scrollWidth: docEl.scrollWidth,
					innerWidth: window.innerWidth,
					brokenImages,
					projectCards,
				};
			});

			if (metrics.scrollWidth > metrics.innerWidth) {
				errors.push(`[${vp.name}] ${route} 發生橫向溢出: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`);
			}
			if (metrics.brokenImages.length > 0) {
				errors.push(`[${vp.name}] ${route} 圖片載入失敗: ${metrics.brokenImages.join(", ")}`);
			}
			if ((route === "/zh-TW" || route === "/en") && metrics.projectCards !== 3) {
				errors.push(`[${vp.name}] ${route} 首頁應顯示 3 個精選專案，實際=${metrics.projectCards}`);
			}
			if ((route === "/zh-TW/projects" || route === "/en/projects") && metrics.projectCards !== 10) {
				errors.push(`[${vp.name}] ${route} 作品集應顯示 10 個專案，實際=${metrics.projectCards}`);
			}

			if ((vp.width === 1440 || vp.width === 390) && (route === "/zh-TW" || route === "/en" || route === "/zh-TW/projects")) {
				const safeName = route.replace(/\//g, "_").replace(/^_/, "");
				await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}_${safeName}.png`), fullPage: false });
			}
		}

		if (consoleErrors.length > 0) {
			errors.push(`[${vp.name}] Console Errors: ${consoleErrors.join(" | ")}`);
		}
		await context.close();
	}
} finally {
	await browser.close();
}

if (errors.length > 0) {
	console.error("❌ E2E 驗證發現問題：");
	for (const e of errors) console.error("  -", e);
	process.exit(1);
}

console.log("✅ Playwright E2E 驗證通過：320px/390px/768px/1440px 中英文頁面皆無橫向溢出、無破圖、無 Console Error，專案數量正確。");
