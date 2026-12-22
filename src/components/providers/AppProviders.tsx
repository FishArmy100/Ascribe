import React from "react";
import { AppSettingsProvider } from "./SettingsProvider";
import { BibleInfoProvider } from "./BibleInfoProvider";
import { BibleDisplaySettingsProvider } from "./BibleDisplaySettingsProvider";
import { ViewHistoryProvider } from "./ViewHistoryProvider";
import { TtsPlayerProvider } from "./TtsPlayerProvider";
import { ModuleInfoProvider } from "./ModuleInfoProvider";
import { ModuleConfigProvider } from "./ModuleConfigProvider";
import AppI18nProvider from "./LanguageProvider";
import TtsVoiceProvider from "./TtsVoiceProvider";
import { PrintBibleFormatProvider } from "./PrintBibleFormatProvider";
import { PrintBibleRangesProvider } from "./PrintBibleRangesProvider";
import { KeyboardShortcutProvider } from "./KeyboardShortcutProvider";
import ContextMenuProvider from "./ContextMenuProvider";
import { BibleReaderProvider } from "./BibleReaderProvider";
import TabTransferProvider from "./TabTransferProvider";

const BLOCKED_SHORTCUTS = [
    "ctrl+p",
]

const PROVIDER_NODES: ((children: React.ReactNode) => React.ReactNode)[] = [
    c => <AppSettingsProvider>{c}</AppSettingsProvider>,
    c => <BibleInfoProvider>{c}</BibleInfoProvider>,
    c => <BibleDisplaySettingsProvider>{c}</BibleDisplaySettingsProvider>,
    c => <BibleReaderProvider>{c}</BibleReaderProvider>,
    c => <ViewHistoryProvider>{c}</ViewHistoryProvider>,
    c => <TtsPlayerProvider>{c}</TtsPlayerProvider>,
    c => <ModuleInfoProvider>{c}</ModuleInfoProvider>,
    c => <ModuleConfigProvider>{c}</ModuleConfigProvider>,
    c => <AppI18nProvider>{c}</AppI18nProvider>,
    c => <TtsVoiceProvider>{c}</TtsVoiceProvider>,
    c => <PrintBibleFormatProvider>{c}</PrintBibleFormatProvider>,
    c => <PrintBibleRangesProvider>{c}</PrintBibleRangesProvider>,
    c => <KeyboardShortcutProvider blocked_shortcuts={BLOCKED_SHORTCUTS}>{c}</KeyboardShortcutProvider>,
    c => <ContextMenuProvider>{c}</ContextMenuProvider>,
    c => <TabTransferProvider>{c}</TabTransferProvider>,
];

export default function AppProviders({ 
    children,
}: { children: React.ReactNode }): React.ReactNode
{
    let providers = children;
    PROVIDER_NODES.forEach(n => {
        providers = n(providers)
    });

    return providers;
}