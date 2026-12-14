import fs from "fs";
import path from "path";

const rootDir = process.cwd();
const ssotPath = path.join(rootDir, "src/data/resume.ssot.json");
const ssot = JSON.parse(fs.readFileSync(ssotPath, "utf8"));

const { default: zhTW } = await import(path.join(rootDir, "src/i18n/translations/zh-TW.js"));
const { default: en } = await import(path.join(rootDir, "src/i18n/translations/en.js"));

const errors = [];

function checkUniqueIds(list, label) {
	const seen = new Set();
	for (const item of list || []) {
		if (!item.id) {
			errors.push(`[${label}] 缺少穩定 id`);
		} else if (seen.has(item.id)) {
			errors.push(`[${label}] 重複的 id: ${item.id}`);
		} else {
			seen.add(item.id);
		}
	}
}

function checkAssetExists(assetPath, label) {
	if (!assetPath || typeof assetPath !== "string") return;
	if (!assetPath.startsWith("/")) return;
	const fullPath = path.join(rootDir, "public", assetPath.slice(1));
	if (!fs.existsSync(fullPath)) {
		errors.push(`[${label}] 找不到資源檔案: ${assetPath}`);
	}
}

// 1. Schema 與 ID 唯一性檢查
if (!ssot.schemaVersion) errors.push("缺少 schemaVersion");
checkUniqueIds(ssot.awards, "awards");
checkUniqueIds(ssot.education, "education");
checkUniqueIds(ssot.experience, "experience");
checkUniqueIds(ssot.projects, "projects");
checkUniqueIds(ssot.publications, "publications");
checkUniqueIds(ssot.certifications, "certifications");

// 2. 雙語數量一致性檢查
const pairs = [
	["awards", zhTW.info.awards?.length, en.info.awards?.length, ssot.awards.length],
	["education", zhTW.education?.length, en.education?.length, ssot.education.length],
	["experience", zhTW.experience?.length, en.experience?.length, ssot.experience.length],
	["projects", zhTW.projects?.length, en.projects?.length, ssot.projects.length],
	["publications", zhTW.publications?.length, en.publications?.length, ssot.publications.length],
	["certifications", zhTW.info.certifications?.length, en.info.certifications?.length, ssot.certifications.length],
];

for (const [name, zhLen, enLen, ssotLen] of pairs) {
	if (zhLen !== enLen || zhLen !== ssotLen) {
		errors.push(`[${name}] 數量不一致: zh-TW=${zhLen}, en=${enLen}, ssot=${ssotLen}`);
	}
}

// 3. 資源路徑存在性檢查
checkAssetExists(ssot.basics?.avatar, "basics.avatar");
for (const a of ssot.awards) checkAssetExists(a.image, `awards.${a.id}.image`);
for (const e of ssot.education) checkAssetExists(e.logo, `education.${e.id}.logo`);
for (const exp of ssot.experience) checkAssetExists(exp.logo, `experience.${exp.id}.logo`);
for (const p of ssot.projects) {
	checkAssetExists(p.logo, `projects.${p.id}.logo`);
	for (const img of p.images || []) checkAssetExists(img, `projects.${p.id}.images`);
}

// 4. 公開資料敏感欄位檢查
const forbiddenKeys = ["birthday", "phone", "address", "military"];
for (const [lang, dict] of [["zh-TW", zhTW], ["en", en]]) {
	for (const key of forbiddenKeys) {
		if (dict?.info?.main?.[key]) {
			errors.push(`[${lang}] info.main 不應包含敏感欄位: ${key}`);
		}
	}
}

if (errors.length > 0) {
	console.error("❌ 資料驗證失敗：");
	for (const err of errors) console.error("  -", err);
	process.exit(1);
}

console.log("✅ 資料驗證通過：ID 唯一性、雙語一致性、資源路徑與公開資料隱私皆符合規範。");
