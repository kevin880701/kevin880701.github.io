import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import PDFDocument from 'pdfkit';

// Paths
const currentDir = process.cwd();
const translationsDir = path.join(currentDir, 'src/i18n/translations');
const publicDir = path.join(currentDir, 'public');
const privateOutDir = path.join(currentDir, 'private-output');

const isPrivateMode = process.argv.includes('--mode=private');

function loadPrivatePhone() {
	if (process.env.PRIVATE_PHONE) return process.env.PRIVATE_PHONE;
	const privateConfigPath = path.join(currentDir, '.resume.private.json');
	if (fs.existsSync(privateConfigPath)) {
		try {
			const cfg = JSON.parse(fs.readFileSync(privateConfigPath, 'utf8'));
			return cfg.phone || '';
		} catch {
			return '';
		}
	}
	return '';
}

function computeFileHash(filePath) {
	return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

// Import ES modules dynamically
const { default: zhTW } = await import(path.join(translationsDir, 'zh-TW.js'));
const { default: en } = await import(path.join(translationsDir, 'en.js'));

let doc;
let INFO;
let ABOUT;
let myEducation;
let myExperience;
let mySkills;
let PROJECTS;
let PUBLICATIONS;
let RESUME;
let LABELS;
let currentLanguage;

// Calculate age dynamically from birthday in user.js
function calculateAge(birthdayString) {
	const birthDate = new Date(birthdayString);
	const today = new Date();
	let age = today.getFullYear() - birthDate.getFullYear();
	const m = today.getMonth() - birthDate.getMonth();
	if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
		age--;
	}
	return age;
}
// Calculate total work experience dynamically from myExperience (max - min)
function getExperienceYearsString() {
	if (!myExperience || myExperience.length === 0) return LABELS.noWorkExperience;

	let minDate = new Date();
	let maxDate = new Date(0);

	myExperience.forEach(exp => {
		const [sYear, sMonth] = exp.startDate.split('/').map(Number);
		const start = new Date(sYear, sMonth - 1, 1);

		let end;
		if (exp.endDate === "至今" || exp.endDate === "Present") {
			end = new Date();
		} else {
			const [eYear, eMonth] = exp.endDate.split('/').map(Number);
			end = new Date(eYear, eMonth - 1, 1);
		}

		if (start < minDate) minDate = start;
		if (end > maxDate) maxDate = end;
	});

	const totalMonths = (maxDate.getFullYear() - minDate.getFullYear()) * 12 + (maxDate.getMonth() - minDate.getMonth());
	const yearsDecimal = (totalMonths / 12).toFixed(1);
	return LABELS.workExperienceYears(yearsDecimal);
}

function setupDocument(outputPath) {
	doc = new PDFDocument({
		size: 'A4',
		margins: { top: 36, bottom: 36, left: 40, right: 40 },
		autoFirstPage: true,
		bufferPages: true
	});

	const writeStream = fs.createWriteStream(outputPath);
	doc.pipe(writeStream);

	// Override doc.text to automatically sanitize Chinese punctuation marks
	// that cause font CID mapping bugs (rendering as weird symbols like ¬, ¯, ︾)
	const originalText = doc.text;
	doc.text = function (text, ...args) {
		if (typeof text === 'string') {
			text = text
				.replace(/「/g, '"')
				.replace(/」/g, '"')
				.replace(/《/g, '"')
				.replace(/》/g, '"')
				.replace(/『/g, '"')
				.replace(/』/g, '"')
				.replace(/〈/g, '"')
				.replace(/〉/g, '"')
				.replace(/（/g, '(')
				.replace(/）/g, ')');
		}
		return originalText.call(this, text, ...args);
	};

	doc.registerFont('Heiti', fontPathLight, 'STHeitiTC-Light');
	doc.registerFont('Heiti-Bold', fontPathMedium, 'STHeitiTC-Medium');

	return writeStream;
}

// Register Fonts (macOS System Chinese Font STHeiti)
const fontPathLight = '/System/Library/Fonts/STHeiti Light.ttc';
const fontPathMedium = '/System/Library/Fonts/STHeiti Medium.ttc';

// Colors
const COLOR_PRIMARY = '#1f2937'; // gray-800
const COLOR_SECONDARY = '#4b5563'; // gray-600
const COLOR_MUTED = '#9ca3af'; // gray-400
const COLOR_ACCENT = '#0e7490'; // deep cyan/teal
const COLOR_LINE = '#e5e7eb'; // gray-200

// Helper: Ensure page space
function checkPageSpace(doc, heightNeeded) {
	const bottomMargin = doc.page.margins.bottom;
	const pageHeight = doc.page.height;
	if (doc.y + heightNeeded > pageHeight - bottomMargin) {
		doc.addPage();
		drawHeaderOnNewPage(doc);
	}
}

function drawHeaderOnNewPage(doc) {
	doc.y = 36; // reset y to top margin
}

// 1. Draw PDF Header
function drawMainHeader() {
	const headerTop = 36;
	const headerHeight = 104;

	// Header visual block background (soft light gray)
	doc.save();
	doc.rect(40, headerTop, 515.28, headerHeight).fill('#f8fafc');
	doc.restore();

	// Profile image (avatar.png) circular crop on the left
	const photoPath = path.join(publicDir, 'avatar.png');
	const photoX = 80;
	const photoY = headerTop + headerHeight / 2;
	const photoRadius = 33;

	if (fs.existsSync(photoPath)) {
		doc.save();
		doc.circle(photoX, photoY, photoRadius).clip();
		doc.image(photoPath, photoX - photoRadius, photoY - photoRadius, { width: photoRadius * 2 });
		doc.restore();
	} else {
		// Draw placeholder circle if no photo
		doc.save();
		doc.circle(photoX, photoY, photoRadius).fillColor('#e2e8f0').fill();
		doc.restore();
	}

	// Name & Core Subtitles
	const textStartX = 136;
	const textWidth = 400;
	doc.fillColor(COLOR_PRIMARY);

	const primaryEdu = myEducation[0];
	const titleText = `${INFO.main.name} | ${LABELS.jobTitle}`;
	const eduLine = RESUME?.education?.[0]
		? `${RESUME.education[0].title}｜${RESUME.education[0].department}`
		: `${primaryEdu.title}｜${primaryEdu.department.replace(/系$/, '')}${primaryEdu.degree}`;
	const infoText = INFO.main.phone
		? `${LABELS.location} | ${INFO.main.phone} | ${INFO.main.email}`
		: `${LABELS.location} | ${INFO.main.email}`;
	const langPrefix = currentLanguage === 'en' ? 'en' : 'zh-TW';
	const websiteUrl = `https://kevin880701.github.io/${langPrefix}`;
	const portfolioUrl = `https://kevin880701.github.io/${langPrefix}/projects`;
	const githubSocial = INFO.socials?.find(s => s.name === 'GitHub');
	const githubUrl = githubSocial ? githubSocial.url : 'https://github.com/kevin880701';

	doc.font('Heiti-Bold').fontSize(17);
	const titleHeight = doc.heightOfString(titleText, { width: textWidth, lineGap: 1 });

	doc.font('Heiti-Bold').fontSize(9.5);
	const eduHeight = doc.heightOfString(eduLine, { width: textWidth, lineGap: 1 });

	doc.font('Heiti').fontSize(8.5);
	const infoHeight = doc.heightOfString(infoText, { width: textWidth, lineGap: 1 });
	const linkHeight = doc.heightOfString(LABELS.website, { width: textWidth, lineGap: 1 });

	const textGap = 5;
	const totalTextHeight = titleHeight + eduHeight + infoHeight + linkHeight + textGap * 3;
	let currentTextY = headerTop + (headerHeight - totalTextHeight) / 2;

	// Name | Title
	doc.fillColor(COLOR_PRIMARY).font('Heiti-Bold').fontSize(17).text(titleText, textStartX, currentTextY, {
		width: textWidth,
		lineGap: 1,
	});
	currentTextY += titleHeight + textGap;

	// Subtitle: School & Degree
	doc.font('Heiti-Bold').fontSize(9.5).fillColor(COLOR_PRIMARY);
	doc.text(eduLine, textStartX, currentTextY, {
		width: textWidth,
		lineGap: 1,
	});
	currentTextY += eduHeight + textGap;

	// Subtitle: Core Info Tagline
	doc.font('Heiti').fontSize(8.5).fillColor(COLOR_SECONDARY);
	doc.text(infoText, textStartX, currentTextY, {
		width: textWidth,
		lineGap: 1,
	});
	currentTextY += infoHeight + textGap;

	// Website, Portfolio & GitHub Text Links
	doc.font('Heiti').fontSize(8.5);
	doc.fillColor(COLOR_ACCENT).text(LABELS.website, textStartX, currentTextY, { link: websiteUrl, underline: true, continued: true });
	doc.fillColor(COLOR_SECONDARY).text('  |  ', { link: null, underline: false, continued: true });
	doc.fillColor(COLOR_ACCENT).text(LABELS.portfolio, { link: portfolioUrl, underline: true, continued: true });
	doc.fillColor(COLOR_SECONDARY).text('  |  ', { link: null, underline: false, continued: true });
	doc.fillColor(COLOR_ACCENT).text('GitHub', { link: githubUrl, underline: true });

	doc.y = headerTop + headerHeight;
}

// 3. Education Section
function drawEducation() {
	checkPageSpace(doc, 70);
	drawSectionTitle(LABELS.education);

	const eduList = RESUME?.education || myEducation;

	eduList.forEach((edu) => {
		const bullets = edu.bullets || edu.resumeDescription || [];
		const hasLogo = edu.logo && fs.existsSync(path.join(publicDir, edu.logo));
		const bulletWidth = hasLogo ? 472 : 502;
		let bulletsHeight = 0;
		doc.font('Heiti').fontSize(9);
		bullets.forEach((desc) => {
			const txt = typeof desc === 'string' ? desc : (desc.text || (desc.parts ? desc.parts.map(p => p.content).join('') : ''));
			bulletsHeight += doc.heightOfString(txt, { width: bulletWidth, lineGap: 2 }) + 4;
		});
		const entryHeight = 24 + bulletsHeight + 6;

		checkPageSpace(doc, entryHeight);
		const startY = doc.y;
		const textX = hasLogo ? 70 : 40;
		const dateWidth = hasLogo ? 485.28 : 515.28;

		if (hasLogo) {
			doc.save();
			doc.roundedRect(40, startY + 2, 20, 20, 4).clip();
			doc.image(path.join(publicDir, edu.logo), 40, startY + 2, { width: 20, height: 20 });
			doc.restore();
		}

		// School Name | Department
		const titleLine = edu.degree ? `${edu.title}｜${edu.department} ${edu.degree}` : `${edu.title}｜${edu.department}`;
		doc.fillColor(COLOR_PRIMARY).font('Heiti-Bold').fontSize(10.5);
		const titleHeight = doc.heightOfString(titleLine, { width: dateWidth - 95 });
		doc.text(titleLine, textX, startY, { width: dateWidth - 95 });

		// Date Range
		doc.fillColor(COLOR_SECONDARY).font('Heiti').fontSize(8.5);
		doc.text(`${edu.startDate} – ${edu.endDate}`, textX, startY + 1, { align: 'right', width: dateWidth });

		// Draw description bullets if present
		let bulletY = startY + titleHeight + 4;
		const bulletTextX = textX;

		if (bullets.length > 0) {
			bullets.forEach((desc) => {
				doc.fillColor(COLOR_SECONDARY).font('Heiti').fontSize(9);
				const txt = typeof desc === 'string' ? desc : (desc.text || '');
				doc.text(txt, bulletTextX, bulletY, { width: bulletWidth, align: 'left', lineGap: 2 });
				const heightEstimate = doc.heightOfString(txt, { width: bulletWidth, lineGap: 2 });
				bulletY += heightEstimate + 4;
			});
		} else {
			bulletY += 4;
		}

		doc.y = bulletY + 6;
	});
}

// 4.5 Awards (獲獎紀錄)
function drawAwards() {
	if (!INFO.awards || INFO.awards.length === 0) return;

	checkPageSpace(doc, 120);
	drawSectionTitle(LABELS.awards);

	const leftX = 40;
	const imgWidth = 80;
	const imgHeight = 50;
	const rightX = 132;
	const rightWidth = 423.28;

	INFO.awards.forEach((item) => {
		checkPageSpace(doc, 62);
		const startY = doc.y;

		// 1. 照片展示 (縮小尺寸，保留質感邊框與圓角裁切)
		const imgPath = item.image ? path.join(publicDir, item.image) : null;
		doc.save();
		doc.roundedRect(leftX, startY, imgWidth, imgHeight, 4).strokeColor(COLOR_LINE).lineWidth(0.5).stroke();
		if (imgPath && fs.existsSync(imgPath)) {
			doc.save();
			doc.roundedRect(leftX + 0.5, startY + 0.5, imgWidth - 1, imgHeight - 1, 3.5).clip();
			doc.image(imgPath, leftX + 0.5, startY + 0.5, {
				fit: [imgWidth - 1, imgHeight - 1],
				align: 'center',
				valign: 'center',
			});
			doc.restore();
		}
		doc.restore();

		// 2. 右側資訊
		doc.font('Heiti-Bold').fontSize(9.5);
		doc.fillColor(COLOR_PRIMARY);
		doc.text(`${item.year} ${item.competition}  ${item.award}`, rightX, startY + 1, { width: rightWidth });

		// 獲獎專案 (加入可點擊超連結導向專案詳細頁)
		doc.y = startY + 15;
		const projectPrefix = currentLanguage === 'en' ? 'Winning Project: ' : '獲獎專案：';
		doc.font('Heiti-Bold').fontSize(8.5).fillColor(COLOR_PRIMARY);
		doc.text(projectPrefix, rightX, doc.y, { continued: true });

		const langPrefix = currentLanguage === 'en' ? 'en' : 'zh-TW';
		const awardUrl = item.link ? `https://kevin880701.github.io/${langPrefix}${item.link.startsWith('/') ? '' : '/'}${item.link}` : '';
		doc.fillColor(COLOR_ACCENT).text(item.project, { link: awardUrl, underline: true });

		// 輔助說明
		doc.y = startY + 28;
		doc.font('Heiti').fontSize(8.5).fillColor(COLOR_SECONDARY);
		const fallbackDesc = item.year === '2026'
			? '榮獲聯發科技教育基金會「智在家鄉」潛力先鋒獎，表彰運用 AI 語音辨識與遊戲化設計對本土語言數位傳承之貢獻。'
			: '榮獲全台最大社會創新競賽聯發科技「智在家鄉」全國首獎，表彰運用 AI 口腔影像辨識改善偏鄉醫療衛教之重大影響力。';
		const descText = RESUME?.awardDescriptions?.[item.year] || fallbackDesc;
		doc.text(descText, rightX, doc.y, { width: rightWidth, lineGap: 1.5 });

		doc.y = startY + imgHeight + 10;
	});

	doc.y += 2;
}

// 4. Experience Section
function drawExperience() {
	checkPageSpace(doc, 90);
	drawSectionTitle(LABELS.workExperience);

	const langPrefix = currentLanguage === 'en' ? 'en' : 'zh-TW';
	const expList = RESUME?.experience || myExperience;

	expList.forEach((exp) => {
		const bullets = exp.bullets || exp.resumeDescription || exp.description;
		const hasLogo = exp.logo && fs.existsSync(path.join(publicDir, exp.logo));
		const textX = hasLogo ? 70 : 55;
		const dateWidth = hasLogo ? 485.28 : 500.28;
		const bulletTextX = hasLogo ? 82 : 67;
		const bulletTextWidth = hasLogo ? 473 : 488;

		// Accurate height estimate for this work entry
		let bulletsHeight = 0;
		doc.font('Heiti').fontSize(9);
		bullets.forEach((desc) => {
			const plainText = desc.text || (desc.parts ? desc.parts.map(p => p.content).join('') : '');
			bulletsHeight += doc.heightOfString(plainText, { width: bulletTextWidth, lineGap: 2 }) + 4;
		});
		const entryHeight = 20 + bulletsHeight + 6;

		checkPageSpace(doc, entryHeight);

		const startY = doc.y;

		if (hasLogo) {
			doc.save();
			doc.roundedRect(40, startY + 2, 20, 20, 4).clip();
			doc.image(path.join(publicDir, exp.logo), 40, startY + 2, { width: 20, height: 20 });
			doc.restore();
		} else {
			doc.save();
			doc.rect(40, startY + 2, 5, 22).fillColor(COLOR_ACCENT).fill();
			doc.restore();
		}

		// Job Title & Date
		doc.fillColor(COLOR_PRIMARY).font('Heiti-Bold').fontSize(10.5);
		doc.text(exp.title, textX, startY);

		doc.fillColor(COLOR_SECONDARY).font('Heiti').fontSize(8.5);
		doc.text(`${exp.startDate} - ${exp.endDate}`, textX, startY, { align: 'right', width: dateWidth });

		// Description bullets
		let bulletY = startY + 19;

		bullets.forEach((desc) => {
			doc.fillColor(COLOR_PRIMARY).font('Heiti').fontSize(9);
			doc.text('•', textX, bulletY, { width: 10 });

			let heightEstimate = 12;

			if (desc.text) {
				doc.text(desc.text, bulletTextX, bulletY, { width: bulletTextWidth, align: 'left', lineGap: 2 });
				heightEstimate = doc.heightOfString(desc.text, { width: bulletTextWidth, lineGap: 2 });
			} else if (desc.parts) {
				const plainText = desc.parts.map(p => p.content).join('');
				heightEstimate = doc.heightOfString(plainText, { width: bulletTextWidth, lineGap: 2 });

				const firstPart = desc.parts[0];
				const isLast = desc.parts.length === 1;

				const firstOptions = {
					width: bulletTextWidth,
					align: 'left',
					lineGap: 2,
					continued: !isLast
				};
				if (firstPart.type === 'link') {
					doc.font(firstPart.bold ? 'Heiti-Bold' : 'Heiti').fillColor(COLOR_ACCENT);
					let url = firstPart.url;
					if (url.startsWith('/')) url = `https://kevin880701.github.io/${langPrefix}${url}`;
					firstOptions.link = url;
				} else if (firstPart.type === 'bold') {
					doc.font('Heiti-Bold').fillColor(COLOR_PRIMARY);
				} else {
					doc.font('Heiti').fillColor(COLOR_PRIMARY);
				}
				doc.text(firstPart.content, bulletTextX, bulletY, firstOptions);

				for (let i = 1; i < desc.parts.length; i++) {
					const part = desc.parts[i];
					const isPartLast = i === desc.parts.length - 1;
					const options = {
						continued: !isPartLast
					};
					if (part.type === 'link') {
						doc.font(part.bold ? 'Heiti-Bold' : 'Heiti').fillColor(COLOR_ACCENT);
						let url = part.url;
						if (url.startsWith('/')) url = `https://kevin880701.github.io/${langPrefix}${url}`;
						options.link = url;
					} else if (part.type === 'bold') {
						doc.font('Heiti-Bold').fillColor(COLOR_PRIMARY);
					} else {
						doc.font('Heiti').fillColor(COLOR_PRIMARY);
					}
					doc.text(part.content, options);
				}
				doc.font('Heiti').fillColor(COLOR_PRIMARY); // restore final state
			}

			bulletY += heightEstimate + 4;
		});

		doc.y = bulletY + 6;
	});
}

// 5. Technical Skills (核心技術 - 精簡橫向條列)
function drawTechnicalSkills() {
	const techSkills = RESUME?.technicalSkills;
	if (!techSkills || techSkills.length === 0) return;

	checkPageSpace(doc, 90);
	drawSectionTitle(LABELS.technicalSkills);

	const sep = currentLanguage === 'en' ? ', ' : '、';
	const labelWidth = 72;
	const startX = 40;
	const itemsX = startX + labelWidth;
	const itemsWidth = 515.28 - labelWidth;

	techSkills.forEach((group) => {
		const plainText = group.items.map(i => (typeof i === 'string' ? i : i.name)).join(sep);
		doc.font('Heiti').fontSize(9);
		const rowHeight = doc.heightOfString(plainText, { width: itemsWidth, lineGap: 1.5 });

		checkPageSpace(doc, rowHeight + 4);
		const rowY = doc.y;

		doc.font('Heiti-Bold').fontSize(9).fillColor(COLOR_PRIMARY);
		doc.text(`${group.category}：`, startX, rowY, { width: labelWidth });

		group.items.forEach((item, idx) => {
			const isObj = typeof item === 'object';
			const name = isObj ? item.name : item;
			const isBold = isObj && item.bold;
			const isLast = idx === group.items.length - 1;

			doc.font(isBold ? 'Heiti-Bold' : 'Heiti')
				.fontSize(9)
				.fillColor(isBold ? COLOR_PRIMARY : COLOR_SECONDARY);

			const textOptions = idx === 0
				? { width: itemsWidth, lineGap: 1.5, continued: !isLast }
				: { continued: !isLast };

			if (idx === 0) {
				doc.text(name, itemsX, rowY, textOptions);
			} else {
				doc.text(name, textOptions);
			}

			if (!isLast) {
				doc.font('Heiti').fillColor(COLOR_SECONDARY).text(sep, { continued: true });
			}
		});

		doc.y = rowY + rowHeight + 4;
	});

	doc.y += 2;
}



// 5.5 Specialties (專長)
function drawSpecialties() {
	const specialties = mySkills.filter(cat => cat.showResume && cat.description && cat.description.trim() !== "");
	if (specialties.length === 0) return;

	checkPageSpace(doc, 60);
	drawSectionTitle(LABELS.specialties);

	specialties.forEach((spec) => {
		const descHeight = doc.heightOfString(spec.description, { width: 487, lineGap: 2.5 });
		
		// 預先估算 tags 需要幾行高度，確保整個專長項目（標題+描述+標籤）不可分割
		const pillHeight = 15;
		const pillGapX = 6;
		const pillGapY = 5;
		const iconSize = 9;
		const startX = 50;

		let tagRows = 1;
		if (spec.skills && spec.skills.length > 0) {
			let curX = startX;
			spec.skills.forEach((skill) => {
				const textWidth = doc.font('Heiti').fontSize(7.5).widthOfString(skill.name);
				let hasIcon = false;
				const iconPath = skill.icon ? path.join(publicDir, skill.icon) : null;
				if (iconPath && fs.existsSync(iconPath) && !iconPath.endsWith('.svg')) {
					hasIcon = true;
				}
				const pillWidth = 6 + (hasIcon ? iconSize + 4 : 0) + textWidth + 6;
				if (curX + pillWidth > 537) {
					curX = startX;
					tagRows++;
				}
				curX += pillWidth + pillGapX;
			});
		}

		const totalTagsHeight = spec.skills && spec.skills.length > 0 ? (tagRows * (pillHeight + pillGapY) + 8) : 0;
		const totalSpecHeight = 20 + descHeight + totalTagsHeight + 16;

		// 整個分類整體檢查換頁，杜絕半途腰斬
		checkPageSpace(doc, totalSpecHeight);

		doc.fillColor(COLOR_PRIMARY).font('Heiti-Bold').fontSize(10);
		doc.text(spec.category, 50, doc.y);

		// Draw the accent line under the category name
		const textWidth = doc.widthOfString(spec.category);
		const lineY = doc.y + 2;
		doc.save();
		doc.strokeColor('#39c8d0').lineWidth(1.2);
		doc.moveTo(50, lineY).lineTo(50 + textWidth, lineY).stroke();
		doc.restore();

		doc.y = lineY + 6;

		doc.fillColor(COLOR_SECONDARY).font('Heiti').fontSize(9);
		doc.text(spec.description, 50, doc.y, { width: 487, lineGap: 2.5 });

		// Draw skills as pill tags under the description
		if (spec.skills && spec.skills.length > 0) {
			doc.y += 8;
			let currentX = startX;
			let currentY = doc.y;

			spec.skills.forEach((skill) => {
				const textWidth = doc.font('Heiti').fontSize(7.5).widthOfString(skill.name);

				let hasIcon = false;
				const iconPath = skill.icon ? path.join(publicDir, skill.icon) : null;
				if (iconPath && fs.existsSync(iconPath) && !iconPath.endsWith('.svg')) {
					hasIcon = true;
				}

				const pillWidth = 6 + (hasIcon ? iconSize + 4 : 0) + textWidth + 6;

				if (currentX + pillWidth > 537) {
					currentX = startX;
					currentY += pillHeight + pillGapY;
				}

				doc.save();
				doc.fillColor('#f3f4f6')
					.roundedRect(currentX, currentY, pillWidth, pillHeight, 3)
					.fill();

				if (hasIcon) {
					doc.image(iconPath, currentX + 6, currentY + (pillHeight - iconSize) / 2, { width: iconSize, height: iconSize });
				}

				doc.fillColor('#4b5563')
					.font('Heiti')
					.fontSize(7.5)
					.text(skill.name, currentX + 6 + (hasIcon ? iconSize + 4 : 0), currentY + 3.5, { lineBreak: false });
				doc.restore();

				currentX += pillWidth + pillGapX;
			});

			doc.y = currentY + pillHeight + 12;
		} else {
			doc.y += 12;
		}
	});
}



// 6.5 Projects (專案成就)
function drawProjects() {
	const resumeProjects = PROJECTS.filter(p => p.showResume);
	if (resumeProjects.length === 0) return;

	checkPageSpace(doc, 100);
	drawSectionTitle(LABELS.projects);

	resumeProjects.forEach((proj) => {
		const descHeight = doc.heightOfString(proj.description, { width: 362, lineGap: 2 });
		const achievementsCount = proj.achievements ? proj.achievements.length : 0;
		// 移除了 features 的高度計算，稍微調整專案總高度的預估
		const projHeight = 35 + descHeight + 15 + (achievementsCount * 14) + 20;

		const heightNeeded = Math.max(projHeight, 100);
		checkPageSpace(doc, heightNeeded);

		const startY = doc.y;
		const leftX = 50;
		const leftWidth = 110;
		const rightX = 175;
		const rightWidth = 362;

		// 1. Draw Left Column (Preview Image / Collage)
		// Draw image border container
		doc.save();
		doc.strokeColor(COLOR_LINE).lineWidth(0.5);
		doc.rect(leftX, startY, leftWidth, 75).stroke();
		doc.restore();

		const mediaImages = proj.media && proj.media.images ? proj.media.images.filter(img => img.src) : [];

		function drawPlaceholder() {
			doc.save();
			doc.fillColor('#f3f4f6').rect(leftX + 1, startY + 1, leftWidth - 2, 73).fill();
			doc.fillColor(COLOR_MUTED).font('Heiti').fontSize(8);
			doc.text('No Preview', leftX, startY + 32, { width: leftWidth, align: 'center' });
			doc.restore();
		}

		if (mediaImages.length > 0) {
			const imgs = mediaImages.slice(0, 3);
			const numImgs = imgs.length;

			if (numImgs === 3) {
				const slotWidth = 34;
				const gap = 2;
				imgs.forEach((img, index) => {
					const imgPath = path.join(publicDir, img.src);
					const xPos = leftX + 2 + index * (slotWidth + gap);
					if (fs.existsSync(imgPath)) {
						doc.image(imgPath, xPos, startY + 2, {
							fit: [slotWidth, 71],
							align: 'center',
							valign: 'center'
						});
					}
				});
			} else if (numImgs === 2) {
				const slotWidth = 52;
				const gap = 2;
				imgs.forEach((img, index) => {
					const imgPath = path.join(publicDir, img.src);
					const xPos = leftX + 2 + index * (slotWidth + gap);
					if (fs.existsSync(imgPath)) {
						doc.image(imgPath, xPos, startY + 2, {
							fit: [slotWidth, 71],
							align: 'center',
							valign: 'center'
						});
					}
				});
			} else {
				const imgPath = path.join(publicDir, imgs[0].src);
				if (fs.existsSync(imgPath)) {
					doc.image(imgPath, leftX + 2, startY + 2, {
						fit: [leftWidth - 4, 71],
						align: 'center',
						valign: 'center'
					});
				} else {
					drawPlaceholder();
				}
			}
		} else if (proj.logo) {
			const logoPath = path.join(publicDir, proj.logo);
			if (fs.existsSync(logoPath)) {
				doc.image(logoPath, leftX + 2, startY + 2, {
					fit: [leftWidth - 4, 71],
					align: 'center',
					valign: 'center'
				});
			} else {
				drawPlaceholder();
			}
		} else {
			drawPlaceholder();
		}

		// 2. Draw Right Column (Text details)
		// Title with Link (優先導向至個人網站對應語言之專案內頁)
		const langPrefix = currentLanguage === 'en' ? 'en' : 'zh-TW';
		let url = proj.slug ? `https://kevin880701.github.io/${langPrefix}/project/${proj.slug}` : proj.link;

		doc.fillColor(COLOR_ACCENT).font('Heiti-Bold').fontSize(11);
		doc.text(proj.title, rightX, startY, { link: url, underline: true });
		doc.y += 4;

		// Description
		doc.fillColor(COLOR_SECONDARY).font('Heiti').fontSize(9);
		doc.text(proj.description, rightX, doc.y, { width: rightWidth, lineGap: 2 });
		doc.y += 6;

		// Achievements List
		if (proj.achievements && proj.achievements.length > 0) {
			proj.achievements.forEach((ach) => {
				doc.fillColor(COLOR_PRIMARY).font('Heiti').fontSize(8.5);
				doc.text(`•  ${ach}`, rightX + 3, doc.y, { width: rightWidth - 3, lineGap: 1.5 });
			});
			doc.y += 4;
		}

		const rightEndY = doc.y;
		const leftEndY = startY + 75;
		doc.y = Math.max(rightEndY, leftEndY) + 15;
	});
}

// 6.7 Publications (著作與論文發表)
function drawPublications() {
	if (!PUBLICATIONS || PUBLICATIONS.length === 0) return;

	checkPageSpace(doc, 100);
	drawSectionTitle(LABELS.publications);

	PUBLICATIONS.forEach((pub, index) => {
		const override = RESUME?.publications?.[index];
		const pubDesc = override?.description || pub.description;
		const typeLabel = override?.typeLabel ? `[${override.typeLabel}] ` : '';

		doc.font('Heiti').fontSize(9);
		const descHeight = doc.heightOfString(pubDesc, { width: 500.28, lineGap: 2 });
		const pubHeight = 32 + descHeight + 22;
		checkPageSpace(doc, pubHeight);

		const startY = doc.y;

		// Left accent color bar
		doc.save();
		doc.rect(40, startY + 2, 4, 12).fillColor('#39c8d0').fill();
		doc.restore();

		// Title with link
		doc.fillColor(COLOR_ACCENT).font('Heiti-Bold').fontSize(9.5);
		doc.text(pub.title, 55, startY, { width: 500.28, link: pub.link, underline: true });
		doc.y += 2;

		// Sub-info: Type | Publisher | Year
		doc.fillColor(COLOR_SECONDARY).font('Heiti').fontSize(8.5);
		const subInfo = `${typeLabel}${pub.publisher} • ${pub.year}`;
		doc.text(subInfo, 55, doc.y);
		doc.y += 4;

		// Description
		doc.fillColor(COLOR_SECONDARY).font('Heiti').fontSize(9);
		doc.text(pubDesc, 55, doc.y, { width: 500.28, lineGap: 2 });
		doc.y += 4;

		// Features (Pill Tags)
		if (pub.features && pub.features.length > 0) {
			const startX = 55;
			const pillHeight = 12;
			const pillGapX = 4;
			const pillGapY = 3;

			let currentX = startX;
			let currentY = doc.y;

			pub.features.forEach((feat) => {
				const featWidth = doc.font('Heiti').fontSize(6.5).widthOfString(feat);
				const pillWidth = 4 + featWidth + 4;

				if (currentX + pillWidth > 545) {
					currentX = startX;
					currentY += pillHeight + pillGapY;
				}

				doc.save();
				doc.fillColor('#f3f4f6')
					.roundedRect(currentX, currentY, pillWidth, pillHeight, 2)
					.fill();

				doc.fillColor('#4b5563')
					.font('Heiti')
					.fontSize(6.5)
					.text(feat, currentX + 4, currentY + 2.5, { lineBreak: false });
				doc.restore();

				currentX += pillWidth + pillGapX;
			});

			doc.y = currentY + pillHeight + 8;
		} else {
			doc.y += 8;
		}
	});
}

// 7. Certifications
function drawCertifications() {
	checkPageSpace(doc, 80);
	drawSectionTitle(LABELS.certifications);

	INFO.certifications.forEach((cert) => {
		checkPageSpace(doc, 16);
		doc.font('Heiti').fontSize(8.5);
		doc.fillColor(COLOR_PRIMARY).text(`•  ${cert.name}`, 45, doc.y, { continued: cert.issuer !== '' });
		if (cert.issuer) {
			doc.fillColor(COLOR_SECONDARY).text(` (${cert.issuer})`);
		} else {
			doc.text('');
		}
		doc.y += 2;
	});
}

// 8. Biography
function drawBiography() {
	checkPageSpace(doc, 80);
	drawSectionTitle(LABELS.biography);

	const bioText = RESUME?.biography || ABOUT.description;
	doc.fillColor(COLOR_PRIMARY).font('Heiti').fontSize(9.5);
	doc.text(bioText, 40, doc.y, { lineGap: 3, align: 'justify' });
}

// Utility: draw section divider & title
function drawSectionTitle(title) {
	doc.y += 6;
	const titleY = doc.y;

	// Draw Section title text
	doc.fillColor(COLOR_PRIMARY).font('Heiti-Bold').fontSize(12).text(title, 40, titleY);

	// Draw section divider line below title
	doc.save();
	doc.strokeColor(COLOR_PRIMARY).lineWidth(1.0);
	doc.moveTo(40, titleY + 16).lineTo(555.28, titleY + 16).stroke();
	doc.restore();

	doc.y = titleY + 23;
}

function getPdfLabels(language, data) {
	const isEnglish = language === 'en';
	return {
		jobTitle: isEnglish ? 'Full-Stack Engineer' : '全端工程師',
		location: isEnglish ? 'Hsinchu City' : '新竹市',
		website: isEnglish ? 'Website' : '個人網站',
		portfolio: isEnglish ? 'Portfolio' : '作品集',
		noWorkExperience: isEnglish ? 'No work experience' : '無工作經歷',
		workExperienceYears: (years) => isEnglish ? `${years} years of work experience` : `${years}年工作經歷`,
		education: data.labels.experience.education,
		workExperience: isEnglish ? 'Work Experience' : '工作經歷',
		totalExperience: isEnglish ? 'Total Experience' : '總年資',
		technicalSkills: isEnglish ? 'Technical Skills' : '核心技術',
		specialties: isEnglish ? 'Specialties' : '專長',
		projects: isEnglish ? 'Project Achievements' : '專案成就',
		publications: isEnglish ? 'Publications' : '著作與論文發表',
		certifications: isEnglish ? 'Certifications' : '專業證照',
		biography: isEnglish ? 'Profile' : '個人簡介',
		awards: isEnglish ? 'Honors & Awards' : '獲獎紀錄',
	};
}

async function generateResume(language, data, filename) {
	currentLanguage = language;
	INFO = data.info;
	ABOUT = data.about;
	myEducation = data.education;
	myExperience = data.experience;
	mySkills = data.skills;
	PROJECTS = data.projects;
	PUBLICATIONS = data.publications;
	RESUME = data.resume;
	LABELS = getPdfLabels(language, data);

	const targetDir = isPrivateMode ? privateOutDir : publicDir;
	if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
	if (isPrivateMode) {
		const privatePhone = loadPrivatePhone();
		if (privatePhone) {
			INFO = { ...INFO, main: { ...INFO.main, phone: privatePhone } };
		} else {
			console.warn('⚠️  未偵測到私人聯絡資料（請設定環境變數 PRIVATE_PHONE 或建立 .resume.private.json），將不顯示手機號碼。');
		}
	}

	const outputPath = path.join(targetDir, filename);
	const writeStream = setupDocument(outputPath);

	// P1: 工作能力 (基本資料 -> 個人簡介 -> 核心技術 -> 工作經歷)
	drawMainHeader();
	drawBiography();
	drawTechnicalSkills();
	drawExperience();

	// P2: 專業成就 (獲獎紀錄 -> 學歷 -> 著作與論文發表 -> 專業證照)
	if (doc.bufferedPageRange().count === 1) {
		doc.addPage();
		drawHeaderOnNewPage(doc);
	}
	drawAwards();
	drawEducation();
	drawPublications();
	drawCertifications();

	const totalPages = doc.bufferedPageRange().count;
	doc.end();

	await new Promise((resolve) => writeStream.on('finish', resolve));
	const relDir = isPrivateMode ? 'private-output' : 'public';
	console.log(`PDF Resume successfully generated at ${relDir}/${filename} (${totalPages} pages)!`);

	if (!isPrivateMode) {
		const zhPdf = path.join(publicDir, 'resume.zh-TW.pdf');
		const enPdf = path.join(publicDir, 'resume.en.pdf');
		const manifest = {
			generatedAt: new Date().toISOString(),
			hashes: {
				ssot: computeFileHash(path.join(currentDir, 'src/data/resume.ssot.json')),
				adapter: computeFileHash(path.join(currentDir, 'src/data/resumeAdapter.js')),
				zhTW: computeFileHash(path.join(translationsDir, 'zh-TW.js')),
				en: computeFileHash(path.join(translationsDir, 'en.js')),
				generator: computeFileHash(path.join(currentDir, 'scripts/generate-pdf.mjs')),
				avatar: computeFileHash(path.join(publicDir, 'avatar.png')),
				...(fs.existsSync(zhPdf) ? { zhPdf: computeFileHash(zhPdf) } : {}),
				...(fs.existsSync(enPdf) ? { enPdf: computeFileHash(enPdf) } : {}),
			},
		};
		fs.writeFileSync(path.join(currentDir, '.resume-pdf-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
	}
}

await generateResume('zh-TW', zhTW, 'resume.zh-TW.pdf');
await generateResume('en', en, 'resume.en.pdf');
