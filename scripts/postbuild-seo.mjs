import fs from "fs";
import path from "path";

const rootDir = process.cwd();
const buildDir = path.join(rootDir, "build");
const baseHtmlPath = path.join(buildDir, "index.html");

if (!fs.existsSync(baseHtmlPath)) {
	console.error("❌ 找不到 build/index.html，請先執行 npm run build");
	process.exit(1);
}

const baseHtml = fs.readFileSync(baseHtmlPath, "utf8");
const ssot = JSON.parse(fs.readFileSync(path.join(rootDir, "src/data/resume.ssot.json"), "utf8"));
const { default: zhTW } = await import(path.join(rootDir, "src/i18n/translations/zh-TW.js"));
const { default: en } = await import(path.join(rootDir, "src/i18n/translations/en.js"));

const SITE_URL = "https://kevin880701.github.io";
const dicts = { "zh-TW": zhTW, en };

function escapeAttr(str = "") {
	return String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildRouteHtml({ lang, routePath, title, description }) {
	const canonical = `${SITE_URL}${routePath}`;
	const altZh = `${SITE_URL}${routePath.replace(/^\/(zh-TW|en)/, "/zh-TW")}`;
	const altEn = `${SITE_URL}${routePath.replace(/^\/(zh-TW|en)/, "/en")}`;
	const ogImage = `${SITE_URL}/homepage.jpg`;

	const metaBlock = `
		<title>${escapeAttr(title)}</title>
		<meta name="description" content="${escapeAttr(description)}" />
		<link rel="canonical" href="${escapeAttr(canonical)}" />
		<link rel="alternate" hreflang="zh-TW" href="${escapeAttr(altZh)}" />
		<link rel="alternate" hreflang="en" href="${escapeAttr(altEn)}" />
		<meta property="og:type" content="website" />
		<meta property="og:title" content="${escapeAttr(title)}" />
		<meta property="og:description" content="${escapeAttr(description)}" />
		<meta property="og:url" content="${escapeAttr(canonical)}" />
		<meta property="og:image" content="${escapeAttr(ogImage)}" />
		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:title" content="${escapeAttr(title)}" />
		<meta name="twitter:description" content="${escapeAttr(description)}" />
		<meta name="twitter:image" content="${escapeAttr(ogImage)}" />`;

	return baseHtml
		.replace(/<html[^>]*>/i, `<html lang="${lang}">`)
		.replace(/<title>[^<]*<\/title>/i, metaBlock);
}

const routes = [];
for (const lang of ["zh-TW", "en"]) {
	const d = dicts[lang];
	const pages = [
		{ sub: "", seoPage: "home", title: d.info.main.title },
		{ sub: "/about", seoPage: "about", title: `${d.labels?.nav?.about || "About"} | ${d.info.main.name}` },
		{ sub: "/experience", seoPage: "experience", title: `${d.labels?.nav?.experience || "Experience"} | ${d.info.main.name}` },
		{ sub: "/projects", seoPage: "projects", title: `${d.labels?.nav?.projects || "Projects"} | ${d.info.main.name}` },
		{ sub: "/contact", seoPage: "contact", title: `${d.labels?.nav?.contact || "Contact"} | ${d.info.main.name}` },
	];

	for (const p of pages) {
		const seoEntry = d.seo.find((s) => s.page === p.seoPage) || d.seo[0];
		routes.push({
			lang,
			routePath: `/${lang}${p.sub}`,
			title: p.title,
			description: seoEntry?.description || "",
		});
	}

	for (const proj of d.projects) {
		routes.push({
			lang,
			routePath: `/${lang}/project/${proj.slug}`,
			title: `${proj.title} | ${d.info.main.name}`,
			description: proj.description,
		});
	}
}

for (const r of routes) {
	const targetDir = path.join(buildDir, r.routePath.slice(1));
	fs.mkdirSync(targetDir, { recursive: true });
	fs.writeFileSync(path.join(targetDir, "index.html"), buildRouteHtml(r));
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((r) => `  <url><loc>${SITE_URL}${r.routePath}</loc><lastmod>${ssot.meta.lastUpdated}</lastmod></url>`).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(buildDir, "sitemap.xml"), sitemap);

console.log(`✅ SEO 靜態路由預生成完成：共產生 ${routes.length} 個靜態頁面與 sitemap.xml`);
