import fs from "fs";
import path from "path";

const rootDir = process.cwd();
const langArg = process.argv.find((a) => a.startsWith("--lang="));
const language = langArg ? langArg.split("=")[1] : "zh-TW";

const ssot = JSON.parse(fs.readFileSync(path.join(rootDir, "src/data/resume.ssot.json"), "utf8"));
const { default: zhTW } = await import(path.join(rootDir, "src/i18n/translations/zh-TW.js"));
const { default: en } = await import(path.join(rootDir, "src/i18n/translations/en.js"));

const dict = language === "en" ? en : zhTW;

const exported = {
	schemaVersion: ssot.schemaVersion,
	language,
	exportedAt: new Date().toISOString(),
	basics: {
		id: ssot.basics.id,
		name: dict.info.main.name,
		email: ssot.basics.email,
		website: ssot.basics.website,
		socials: ssot.basics.socials,
	},
	experience: dict.experience.map((e, i) => ({ id: ssot.experience[i]?.id, ...e })),
	education: dict.education.map((e, i) => ({ id: ssot.education[i]?.id, ...e })),
	projects: dict.projects.map((p) => ({ id: p.slug, ...p })),
	awards: dict.info.awards.map((a, i) => ({ id: ssot.awards[i]?.id, ...a })),
	publications: dict.publications.map((p, i) => ({ id: ssot.publications[i]?.id, ...p })),
	certifications: dict.info.certifications.map((c, i) => ({ id: ssot.certifications[i]?.id, ...c })),
};

console.log(JSON.stringify(exported, null, 2));
