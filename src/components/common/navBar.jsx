import React from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
	faHouse,
	faUser,
	faBriefcase,
	faFolder,
	faEnvelope,
} from "@fortawesome/free-solid-svg-icons";

import { useI18n } from "../../i18n/LanguageContext";
import Logo from "./logo";
import LanguageSwitcher from "./languageSwitcher";
import "./styles/navBar.css";

const NavBar = (props) => {
	const { active } = props;
	const { data, localizedPath } = useI18n();
	const { nav, mobileNav } = data.labels;

	const mobileItems = [
		{ id: "home", to: "/", icon: faHouse, label: mobileNav?.home || "首頁" },
		{ id: "about", to: "/about", icon: faUser, label: mobileNav?.about || "關於" },
		{ id: "experience", to: "/experience", icon: faBriefcase, label: mobileNav?.experience || "經歷" },
		{ id: "projects", to: "/projects", icon: faFolder, label: mobileNav?.projects || "專案" },
		{ id: "contact", to: "/contact", icon: faEnvelope, label: mobileNav?.contact || "聯絡" },
	];

	return (
		<React.Fragment>
			{/* 桌面版頂部導覽列 */}
			<div className="nav-container">
				<nav className="navbar" aria-label="Main navigation">
					<div className="nav-background">
						<ul className="nav-list">
							<li
								className={
									active === "home"
										? "nav-item active"
										: "nav-item"
								}
							>
								<Link to={localizedPath("/")}>{nav.home}</Link>
							</li>
							<li
								className={
									active === "about"
										? "nav-item active"
										: "nav-item"
								}
							>
								<Link to={localizedPath("/about")}>{nav.about}</Link>
							</li>
							<li
								className={
									active === "experience"
										? "nav-item active"
										: "nav-item"
								}
							>
								<Link to={localizedPath("/experience")}>{nav.experience}</Link>
							</li>
							<li
								className={
									active === "projects"
										? "nav-item active"
										: "nav-item"
								}
							>
								<Link to={localizedPath("/projects")}>{nav.projects}</Link>
							</li>
							<li
								className={
									active === "contact"
										? "nav-item active"
										: "nav-item"
								}
							>
								<Link to={localizedPath("/contact")}>{nav.contact}</Link>
							</li>
						</ul>
					</div>
				</nav>
			</div>

			{/* 手機版精簡頂部 Header */}
			<header className="mobile-header">
				<Link to={localizedPath("/")} className="mobile-header-brand" aria-label="Hao-Ran Liu">
					<Logo width={32} link={false} />
					<span className="mobile-header-name">Hao-Ran Liu</span>
				</Link>
				<LanguageSwitcher inline />
			</header>

			{/* 手機版底部浮動膠囊導覽列 */}
			<nav className="mobile-bottom-nav" aria-label="Mobile navigation">
				{mobileItems.map((item) => {
					const isActive = active === item.id;
					return (
						<Link
							key={item.id}
							to={localizedPath(item.to)}
							className={
								isActive
									? "mobile-bottom-nav-item active"
									: "mobile-bottom-nav-item"
							}
							aria-current={isActive ? "page" : undefined}
						>
							<FontAwesomeIcon icon={item.icon} className="mobile-bottom-nav-icon" aria-hidden="true" />
							<span className="mobile-bottom-nav-label">{item.label}</span>
						</Link>
					);
				})}
			</nav>
		</React.Fragment>
	);
};

export default NavBar;
