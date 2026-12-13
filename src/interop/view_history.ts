import { invoke } from "@tauri-apps/api/core";
import { ChapterId, use_format_chapter_id, use_format_verse_id } from "./bible";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { pretty_print_word_search_query, WordSearchQuery } from "./searching";
import { useCallback, useMemo } from "react";
import { use_app_i18n } from "@components/providers/LanguageProvider";
import __t from "@fisharmy100/react-auto-i18n";
import { use_module_configs } from "@components/providers/ModuleConfigProvider";
import { use_module_infos } from "@components/providers/ModuleInfoProvider";
import { use_format_ref_id } from "./bible/ref_id";
import { use_bible_display_settings } from "@components/providers/BibleDisplaySettingsProvider";
import { use_bible_infos } from "@components/providers/BibleInfoProvider";

export type EntrySelector = |{
    type: "page",
    index: number,
} |{
    type: "entry",
    id: number,
}

export type ChapterHistoryEntry = {
    type: 'chapter',
    chapter: ChapterId,
}

export type VerseHistoryEntry = {
    type: "verse",
    chapter: ChapterId,
    start: number,
    end: number | null,
}

export type WordSearchHistoryEntry = {
    type: "word_search",
    query: WordSearchQuery,
    page_index: number,
    raw: string | null,
}

export type SettingsHistoryEntry = {
    type: "settings",
}

export type ModuleListEntry = {
    type: "module_list",
}

export type ModuleInspectorEntry = {
    type: "module_inspector",
    module: string,
    selector: EntrySelector | null,
}

export type ModuleWordSearchEntry = {
    type: "module_word_search",
    searched_modules: string[],
    query: WordSearchQuery,
    page_index: number,
    raw: string | null,
}

export type BiblePrinterEntry = {
    type: "bible_printer"
}

export type InfoPageEntry = {
    type: "info_page"
}

export type ViewHistoryEntry = 
    | ChapterHistoryEntry
    | VerseHistoryEntry
    | WordSearchHistoryEntry
    | SettingsHistoryEntry
    | ModuleInspectorEntry
    | ModuleListEntry
    | ModuleWordSearchEntry
    | BiblePrinterEntry
    | InfoPageEntry

export type WindowHistoryInfo = {
    id: string,
    tabs: ViewHistoryEntry[],
    selected_tab: number,
    is_last: boolean,
    is_first: boolean,
}

export type ViewHistoryInfo = {
    windows: WindowHistoryInfo[],
};

export type ViewHistoryChangedEvent = {
    old: ViewHistoryInfo,
    new: ViewHistoryInfo,
};

export function use_get_view_history_entry_title(): (entry: ViewHistoryEntry) => string 
{
    const i18n = use_app_i18n();
    const modules = use_module_infos();

    const bible = use_bible_display_settings().bible_display_settings.bible_version;

    const strings = useMemo(() => ({
        printer: __t("tabs.titles.printer", "Printer"),
        info: __t("tabs.titles.info", "Info"),
        module_list: __t("tabs.titles.module_list", "Modules"),
        settings: __t("tabs.titles.settings", "Settings")
    }), [i18n]);

    const formatter = use_format_ref_id();
    const chapter_formatter = use_format_chapter_id();

    const { get_book_display_name, get_bible_display_name } = use_bible_infos()

    return useCallback((entry: ViewHistoryEntry): string => {
        if (entry.type === "bible_printer")
        {
            return strings.printer
        }
        else if (entry.type === "chapter")
        {
            return chapter_formatter(entry.chapter, bible);
        }
        else if (entry.type === "info_page")
        {
            return strings.info
        }
        else if (entry.type === "module_inspector")
        {
            return modules.module_infos[entry.module]?.name ?? entry.module;
        }
        else if (entry.type === "module_list")
        {
            return strings.module_list
        }
        else if (entry.type === "settings")
        {
            return strings.settings
        }
        else if (entry.type === "verse")
        {
            const bible_name = get_bible_display_name(bible);
            const book_name = get_book_display_name(bible, entry.chapter.book);
            if (entry.end !== null)
            {
                return `${book_name} ${entry.chapter.chapter}:${entry.start}-${entry.end} ${bible_name}`
            }
            else 
            {
                return `${book_name} ${entry.chapter.chapter}:${entry.start} ${bible_name}`
            }
        }
        else if (entry.type === "word_search" || entry.type === "module_word_search")
        {
            return pretty_print_word_search_query(entry.query, get_book_display_name, get_bible_display_name);
        }
        else
        {
            console.error(`Unknown entry type: ${(entry as any).type}`);
            return "???";
        }
    }, [strings, formatter, get_book_display_name, get_bible_display_name, chapter_formatter, bible])
}

export async function backend_vh_new_window(entry: ViewHistoryEntry): Promise<string>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "new_window",
            entry,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_window_from_tab(window_id: string, tab_index: number): Promise<string | null>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "window_from_tab",
            window_id,
            tab_index,
        }
    });
    
    return JSON.parse(s);
}

export async function backend_vh_new_tab(window_id: string, entry: ViewHistoryEntry): Promise<number>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "new_tab",
            window_id,
            entry,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_set_selected_tab(window_id: string, tab_index: number): Promise<boolean>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "set_selected_tab",
            window_id,
            tab_index,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_push_entry(window_id: string, tab_index: number, entry: ViewHistoryEntry): Promise<boolean>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "push_entry",
            window_id,
            tab_index,
            entry,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_back(window_id: string, tab_index: number): Promise<boolean>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "back",
            window_id,
            tab_index,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_forward(window_id: string, tab_index: number): Promise<boolean>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "forward",
            window_id,
            tab_index,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_close_window(window_id: string): Promise<boolean>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "close_window",
            window_id,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_close_tab(window_id: string, tab_index: number): Promise<boolean>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "close_tab",
            window_id,
            tab_index,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_swap_tabs(window: string, tab_start: number, tab_end: number): Promise<boolean>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "swap_tabs",
            window,
            tab_start,
            tab_end,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_push_mod_word_search(window_id: string, tab_index: number, search: string, searched_modules: string[]): Promise<string | null>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "push_mod_word_search",
            window_id,
            tab_index,
            search,
            searched_modules,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_push_search(window_id: string, tab_index: number, search: string): Promise<string | null>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "push_search",
            window_id,
            tab_index,
            search,
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_get_info(): Promise<ViewHistoryInfo>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "get_info",
        }
    });
    return JSON.parse(s);
}

export async function backend_vh_clear_all(): Promise<void>
{
    await invoke<string>("run_view_history_command", {
        command: {
            type: "get_info",
        }
    });
}

export async function backend_vh_to_last_bible_page(window_id: string, tab_index: number): Promise<boolean>
{
    const s = await invoke<string>("run_view_history_command", {
        command: {
            type: "to_last_bible_entry",
            window_id,
            tab_index,
        }
    });
    return JSON.parse(s);
}

export function listen_view_history_changed(listener: (e: ViewHistoryChangedEvent) => void): Promise<UnlistenFn>
{
    return listen<ViewHistoryChangedEvent>("view-history-changed", e => {
        listener(e.payload)
    })
}