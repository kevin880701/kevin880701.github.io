import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilePdf, faTrophy, faArrowRight } from "@fortawesome/free-solid-svg-icons";

import Logo from "../components/common/logo";
import Footer from "../components/common/footer";
import NavBar from "../components/common/navBar";
import Works from "../components/homepage/works";
import AllProjects from "../components/projects/allProjects";

import { useI18n } from "../i18n/LanguageContext";

import "./styles/homepage.css";

const Homepage = () => {
	const { data, language, localizedPath } = useI18n();
	const { info: INFO, seo: SEO, labels } = data;
	const [stayLogo, setStayLogo] = useState(false);
	const [logoSize, setLogoSize] = useState(80);
	const [oldLogoSize, setOldLogoSize] = useState(80);

	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	useEffect(() => {
		const handleScroll = () => {
			let scroll = Math.round(window.pageYOffset, 2);

			let newLogoSize = 80 - (scroll * 4) / 10;

			if (newLogoSize < oldLogoSize) {
				if (newLogoSize > 40) {
					setLogoSize(newLogoSize);
					setOldLogoSize(newLogoSize);
					setStayLogo(false);
				} else {
					setStayLogo(true);
				}
			} else {
				setLogoSize(newLogoSize);
				setStayLogo(false);
			}
		};

		window.addEventListener("scroll", handleScroll);
		return () => window.removeEventListener("scroll", handleScroll);
	}, [logoSize, oldLogoSize]);

	const currentSEO = SEO.find((item) => item.page === "home");

	const logoStyle = {
		display: "flex",
		position: stayLogo ? "fixed" : "relative",
		top: stayLogo ? "3vh" : "auto",
		zIndex: 999,
		border: stayLogo ? "1px solid white" : "none",
		borderRadius: stayLogo ? "50%" : "none",
		boxShadow: stayLogo ? "0px 4px 10px rgba(0, 0, 0, 0.25)" : "none",
	};

	return (
		<React.Fragment>
			<Helmet>
				<title>{INFO.main.title}</title>
				<meta name="description" content={currentSEO.description} />
				<meta
					name="keywords"
					content={currentSEO.keywords.join(", ")}
				/>
			</Helmet>

			<div className="page-content">
				<NavBar active="home" />
				<div className="content-wrapper">
					<div className="homepage-container">
						<div className="homepage-first-area">
							<div className="homepage-first-area-left-side">
								<div className="homepage-logo-container">
									<div style={logoStyle}>
										<Logo width={logoSize} link={false} />
									</div>
								</div>

								<div className="title homepage-title">
									{INFO.homepage.title}
								</div>

								{INFO.homepage.subtitle && (
									<div className="homepage-role-subtitle">
										{INFO.homepage.subtitle}
									</div>
								)}

								{INFO.homepage.description && (
									<div className="subtitle homepage-subtitle">
										{INFO.homepage.description}
									</div>
								)}

								<div className="homepage-cta-group">
									<a
										href={language === "en" ? "/resume.en.pdf" : "/resume.zh-TW.pdf"}
										target="_blank"
										rel="noreferrer"
										className="homepage-cta-primary"
										title={labels.home.downloadResume}
										download
									>
										<FontAwesomeIcon
											icon={faFilePdf}
											className="homepage-cta-icon"
										/>
										<span>{labels.home.downloadResume}</span>
									</a>

									<Link
										to={localizedPath("/projects")}
										className="homepage-cta-secondary"
										title={labels.home.exploreProjects}
									>
										<span>{labels.home.exploreProjects}</span>
										<FontAwesomeIcon
											icon={faArrowRight}
											className="homepage-cta-icon"
										/>
									</Link>
								</div>

								<div className="homepage-socials">
									{INFO.socials.map((social, index) => (
										<a
											key={index}
											href={social.url}
											target="_blank"
											rel="noreferrer"
											title={social.name}
										>
											<img
												src={social.logo}
												alt={social.name}
												className="homepage-social-icon"
											/>
										</a>
									))}
								</div>
							</div>

							<div className="homepage-first-area-right-side">
								<div className="homepage-image-container">
									<div className="homepage-image-wrapper">
										<img
											src="/homepage.jpg"
											alt="homepage"
											className="homepage-image"
										/>
									</div>
								</div>
							</div>
						</div>

						{INFO.awards && INFO.awards.length > 0 && (
							<div className="homepage-awards-section">
								<div className="homepage-awards-header">
									<FontAwesomeIcon icon={faTrophy} className="homepage-awards-header-icon" />
									<span className="homepage-awards-header-title">
										{labels.home.awardsTitle || "競賽得獎成就"}
									</span>
								</div>
								<div className="homepage-awards-grid">
									{INFO.awards.map((award, index) => (
										<Link
											key={index}
											to={localizedPath(award.link)}
											className="homepage-award-card"
										>
											<div className="homepage-award-badge-wrapper">
												<span className="homepage-award-year">{award.year}</span>
												<span className="homepage-award-badge">{award.badge}</span>
											</div>
											<div className="homepage-award-content">
												<div className="homepage-award-title-row">
													<span className="homepage-award-competition">
														{award.competition}
													</span>
													<span className="homepage-award-name">
														{award.award}
													</span>
												</div>
												<div className="homepage-award-project">
													<span>{award.project}</span>
													<FontAwesomeIcon
														icon={faArrowRight}
														className="homepage-award-arrow"
													/>
												</div>
											</div>
										</Link>
									))}
								</div>
							</div>
						)}

						<div className="homepage-projects">
							<AllProjects featuredOnly />
						</div>

						<div className="homepage-after-title">

							<div className="homepage-works">
								<Works />
							</div>
						</div>

						<div className="page-footer">
							<Footer />
						</div>
					</div>
				</div>
			</div>
		</React.Fragment>
	);
};

export default Homepage;
