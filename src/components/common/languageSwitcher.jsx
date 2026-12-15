import React from "react";

import { useI18n } from "../../i18n/LanguageContext";
import "./styles/languageSwitcher.css";

const LanguageSwitcher = ({ inline = false }) => {
	const { language, setLanguage } = useI18n();
	const nextLanguage = language === "zh-TW" ? "en" : "zh-TW";

	return (
		<button
			type="button"
			className={inline ? "language-switcher language-switcher--inline" : "language-switcher"}
			onClick={() => setLanguage(nextLanguage)}
			aria-label="Switch language"
		>
			{nextLanguage === "en" ? "EN" : "中文"}
		</button>
	);
};

export default LanguageSwitcher;
