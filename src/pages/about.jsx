import React, { useEffect } from "react";
import { Helmet } from "react-helmet";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUpRightFromSquare } from "@fortawesome/free-solid-svg-icons";

import NavBar from "../components/common/navBar";
import Footer from "../components/common/footer";
import Logo from "../components/common/logo";

import { useI18n } from "../i18n/LanguageContext";

import "./styles/about.css";
import Skills from "../components/about/skills";
import ExperienceItem from "../components/experience/experienceItem";

const About = () => {
	const { data } = useI18n();
	const {
		info: INFO,
		about: ABOUT,
		seo: SEO,
		education: myEducation,
		publications: myPublications,
		labels,
	} = data;

	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	const currentSEO = SEO.find((item) => item.page === "about");

	return (
		<React.Fragment>
			<Helmet>
				<title>{`About | ${INFO.main.title}`}</title>
				<meta name="description" content={currentSEO.description} />
				<meta
					name="keywords"
					content={currentSEO.keywords.join(", ")}
				/>
			</Helmet>

			<div className="page-content">
				<NavBar active="about" />
				<div className="content-wrapper">
					<div className="about-logo-container">
						<div className="about-logo">
							<Logo width={46} />
						</div>
					</div>

					<div className="about-container">
						<div className="about-main">
							<div className="about-right-side">
								<h1 className="title about-title">
									{ABOUT.title}
								</h1>

								<div className="subtitle about-subtitle  pre-wrap-text">
									{ABOUT.description}
								</div>
							</div>
						</div>
					</div>
					<Skills />

					{/* 學歷 */}
					{myEducation && myEducation.length > 0 && (
						<section className="about-section">
							<h2 className="about-section-header">{labels.about.educationTitle}</h2>
							<div className="about-education-list">
								{myEducation.map((item, index) => (
									<div className="about-education-item" key={`edu-${index}`}>
										<ExperienceItem
											date={`${item.startDate} - ${item.endDate}`}
											title={`${item.title} | ${item.department} ${item.degree}`}
											description={item.description}
											logo={item.logo}
										/>
									</div>
								))}
							</div>
						</section>
					)}

					{/* 著作與論文發表 */}
					{myPublications && myPublications.length > 0 && (
						<section className="about-section">
							<h2 className="about-section-header">{labels.about.publicationsTitle}</h2>
							<div className="about-publications-list">
								{myPublications.map((pub, index) =>
									pub.link ? (
										<a
											className="about-pub-card about-pub-card--clickable"
											key={`pub-${index}`}
											href={pub.link}
											target="_blank"
											rel="noreferrer"
										>
											<div className="about-pub-meta">
												<span className="about-pub-year">{pub.year}</span>
												<span className="about-pub-type">{pub.type}</span>
												<FontAwesomeIcon
													icon={faArrowUpRightFromSquare}
													className="about-pub-external-icon"
													aria-hidden="true"
												/>
											</div>
											<h3 className="about-pub-title">{pub.title}</h3>
											<div className="about-pub-publisher">{pub.publisher}</div>
										</a>
									) : (
										<div className="about-pub-card" key={`pub-${index}`}>
											<div className="about-pub-meta">
												<span className="about-pub-year">{pub.year}</span>
												<span className="about-pub-type">{pub.type}</span>
											</div>
											<h3 className="about-pub-title">{pub.title}</h3>
											<div className="about-pub-publisher">{pub.publisher}</div>
										</div>
									)
								)}
							</div>
						</section>
					)}

					{/* 專業證照 */}
					{INFO.certifications && INFO.certifications.length > 0 && (
						<section className="about-section">
							<h2 className="about-section-header">{labels.about.certificationsTitle}</h2>
							<div className="about-cert-grid">
								{INFO.certifications.map((cert, index) => (
									<div className="about-cert-card" key={`cert-${index}`}>
										<div className="about-cert-name">{cert.name}</div>
										<div className="about-cert-issuer">{cert.issuer}</div>
									</div>
								))}
							</div>
						</section>
					)}

					<div className="page-footer">
						<Footer />
					</div>
				</div>
			</div>
		</React.Fragment>
	);
};

export default About;
