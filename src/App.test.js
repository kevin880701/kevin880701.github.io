import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { getLocalizedDictionary, exportResumeJson } from "./data/resumeAdapter";

// Mock window.scrollTo for jsdom
window.scrollTo = () => {};

test("renders App with real MemoryRouter without crashing", () => {
	const { container } = render(
		<MemoryRouter initialEntries={["/zh-TW"]}>
			<App />
		</MemoryRouter>
	);
	expect(container).toBeInTheDocument();
});

test("SSOT adapter formats dates and preserves stable IDs", () => {
	const zhDict = getLocalizedDictionary("zh-TW");
	const enDict = getLocalizedDictionary("en");

	expect(zhDict.experience[0].endDate).toBe("至今");
	expect(enDict.experience[0].endDate).toBe("Present");
	expect(zhDict.experience[0].id).toBeTruthy();
	expect(zhDict.projects.length).toBe(10);
	expect(zhDict.projects.filter((p) => p.featured).length).toBe(3);

	const exported = exportResumeJson("zh-TW");
	expect(exported.schemaVersion).toBe("1.0.0");
	expect(exported.basics.phone).toBeUndefined();
});
