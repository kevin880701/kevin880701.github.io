import ssot from "./resume.ssot.json";
import zhTW from "../i18n/translations/zh-TW";
import en from "../i18n/translations/en";

const rawDictionaries = {
	"zh-TW": zhTW,
	en,
};

function formatDisplayDate(isoDate, language, isEnd = false) {
	if (!isoDate) return isEnd ? (language === "en" ? "Present" : "至今") : "";
	return isoDate.replace(/-/g, "/");
}

/**
 * 將 SSOT 主資料與指定語系文案合併，回傳與現有元件相容的字典物件
 * @param {"zh-TW"|"en"} language
 */
export function getLocalizedDictionary(language = "zh-TW") {
	const base = rawDictionaries[language] || zhTW;

	return {
		...base,
		info: {
			...base.info,
			main: {
				...base.info.main,
				email: ssot.basics.email,
			},
			awards: (base.info.awards || []).map((item, idx) => {
				const fact = ssot.awards[idx];
				return fact
					? {
							...item,
							id: fact.id,
							year: fact.year,
							badge: fact.badge,
							image: fact.image,
							link: fact.link,
							projectId: fact.projectId,
						}
					: item;
			}),
			certifications: (base.info.certifications || []).map((item, idx) => {
				const fact = ssot.certifications[idx];
				return fact ? { ...item, id: fact.id } : item;
			}),
		},
		education: (base.education || []).map((item, idx) => {
			const fact = ssot.education[idx];
			return fact
				? {
						...item,
						id: fact.id,
						startDate: formatDisplayDate(fact.startDate, language, false),
						endDate: formatDisplayDate(fact.endDate, language, true),
						logo: fact.logo,
					}
				: item;
		}),
		experience: (base.experience || []).map((item, idx) => {
			const fact = ssot.experience[idx];
			return fact
				? {
						...item,
						id: fact.id,
						startDate: formatDisplayDate(fact.startDate, language, false),
						endDate: formatDisplayDate(fact.endDate, language, true),
						logo: fact.logo,
					}
				: item;
		}),
		projects: (base.projects || [])
			.filter((item) => {
				const fact = ssot.projects.find((p) => p.slug === item.slug);
				return !fact?.hidden;
			})
			.map((item) => {
			const fact = ssot.projects.find((p) => p.slug === item.slug);
			return fact
				? {
						...item,
						id: fact.id,
						slug: fact.slug,
						featured: Boolean(fact.featured),
						showResume: fact.showResume,
						logo: fact.logo,
						link: fact.link || item.link,
						technologies: fact.technologies,
					}
				: item;
		}),
		publications: (base.publications || []).map((item, idx) => {
			const fact = ssot.publications[idx];
			return fact
				? {
						...item,
						id: fact.id,
						date: fact.date,
						link: fact.link || item.link,
					}
				: item;
		}),
	};
}

/**
 * 匯出標準化、具版本標記的 JSON 履歷資料，供未來 Resume Sync Assistant 使用
 * @param {"zh-TW"|"en"} language
 */
export function exportResumeJson(language = "zh-TW") {
	const dict = getLocalizedDictionary(language);
	return {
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
		experience: dict.experience,
		education: dict.education,
		projects: dict.projects,
		awards: dict.info.awards,
		publications: dict.publications,
		certifications: dict.info.certifications,
	};
}
