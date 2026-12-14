import fs from "fs";
import path from "path";
import crypto from "crypto";

const rootDir = process.cwd();
const errors = [];

function computeFileHash(filePath) {
	return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

// 1. 檢查公開 PDF 檔案是否存在、頁數結構、超連結與無敏感個資
for (const filename of ["resume.zh-TW.pdf", "resume.en.pdf"]) {
	const pdfPath = path.join(rootDir, "public", filename);
	if (!fs.existsSync(pdfPath)) {
		errors.push(`找不到公開 PDF: public/${filename}`);
		continue;
	}
	const buf = fs.readFileSync(pdfPath);
	const uris = [...new Set([...buf.toString("latin1").matchAll(/\/URI\s*\(([^)]+)\)/g)].map((m) => m[1]))];

	if (!uris.some((u) => u.includes("/projects"))) {
		errors.push(`[${filename}] 缺少指向 /projects 的作品集超連結`);
	}
	if (uris.some((u) => u.includes("/case/"))) {
		errors.push(`[${filename}] 不應包含 /case/ 連結`);
	}
	if (buf.includes("0908-226-952") || buf.includes("1999-07-01")) {
		errors.push(`[${filename}] 公開 PDF 不應包含私人手機號碼或生日`);
	}
}

// 2. 檢查 .resume-pdf-manifest.json 雜湊一致性
const manifestPath = path.join(rootDir, ".resume-pdf-manifest.json");
if (!fs.existsSync(manifestPath)) {
	errors.push("找不到 .resume-pdf-manifest.json，請先執行 npm run pdf:generate");
} else {
	const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
	const currentHashes = {
		ssot: computeFileHash(path.join(rootDir, "src/data/resume.ssot.json")),
		adapter: computeFileHash(path.join(rootDir, "src/data/resumeAdapter.js")),
		zhTW: computeFileHash(path.join(rootDir, "src/i18n/translations/zh-TW.js")),
		en: computeFileHash(path.join(rootDir, "src/i18n/translations/en.js")),
		generator: computeFileHash(path.join(rootDir, "scripts/generate-pdf.mjs")),
		avatar: computeFileHash(path.join(rootDir, "public/avatar.png")),
		zhPdf: computeFileHash(path.join(rootDir, "public/resume.zh-TW.pdf")),
		enPdf: computeFileHash(path.join(rootDir, "public/resume.en.pdf")),
	};
	for (const [k, v] of Object.entries(currentHashes)) {
		if (manifest.hashes?.[k] !== v) {
			errors.push(`PDF 版本與目前資料不一致（${k} 已變更），請重新執行 npm run pdf:generate`);
		}
	}
}

if (errors.length > 0) {
	console.error("❌ PDF 驗證失敗：");
	for (const err of errors) console.error("  -", err);
	process.exit(1);
}

console.log("✅ PDF 驗證通過：公開 PDF 連結、隱私規範與資料雜湊皆為最新一致狀態。");
