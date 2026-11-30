import React from "react";
import BiblePage from "./pages/bible_page/BiblePage";
import { use_view_history } from "@components/providers/ViewHistoryProvider";
import SearchPage from "./pages/search_page/SearchPage";
import SettingsPage from "./pages/settings_page/SettingsPage";
import ModuleListPage from "./pages/modules_pages/module_list/ModuleListPage";
import { ModuleInspectorPage } from "./pages/modules_pages/module_inspector/ModuleInspectorPage";
import ModuleWordSearchPage from "./pages/modules_pages/module_word_search/ModuleWordSearchPage";
import BiblePrinterPage from "./pages/bible_printer/BiblePrinterPage";
import { Box } from "@mui/material";
import InfoPage from "./pages/info_page/InfoPage";
import TabBar from "@components/tab_bar/TabBar";
import { PAGE_HEADER_SPACING } from "./pages/page_utils";

export default function App(): React.ReactElement
{
	return (
		<Box>
			<TabBar />
			<Box
				sx={{
					position: "fixed",
					top: t => t.spacing(PAGE_HEADER_SPACING),
					bottom: 0,
					left: 0,
					paddingTop: t => t.spacing(2),
					width: "100%",
					overflowY: "auto",
					overflowX: "hidden",
				}}
			>
				<AppInner />
			</Box>
		</Box>
	)
}

function AppInner(): React.ReactElement
{
	const view_history = use_view_history();
	let current = view_history.get_current();
	if (current.type === "chapter" || current.type === "verse")
	{
		return <BiblePage entry={current}/>;
	}
	else if (current.type === "word_search")
	{
		return <SearchPage entry={current}/>
	}
	else if (current.type === "settings")
	{
		return <SettingsPage />
	}
	else if (current.type === "module_list")
	{
		return <ModuleListPage />
	}
	else if (current.type === "module_inspector")
	{
		return <ModuleInspectorPage entry={current}/>
	}
	else if (current.type === "module_word_search")
	{
		return <ModuleWordSearchPage entry={current} />
	}
	else if (current.type === "bible_printer")
	{
		return <BiblePrinterPage />
	}
	else if (current.type === "info_page")
	{
		return <InfoPage />
	}
	else
	{
		console.error("Should not have gotten here");
		return <></>
	}
}