import { BUTTON_PADDING, BUTTON_SIZE } from "@components/core/ImageButton";
import { AppBar, Box, useTheme } from "@mui/material";
import React from "react";
import __t from "@fisharmy100/react-auto-i18n";
import WindowControlButtons from "./WindowControlButtons";
import AscribeIcon from "./AscribeIcon";
import TabBarTabs from "./TabBarTabs";
import NavButtons from "./NavButtons";

export type TabBarProps = {

}

export const TAB_BAR_BORDER_WIDTH: number = 1 / 8
export const TAB_BAR_HEIGHT: number = BUTTON_SIZE + BUTTON_PADDING * 2 + TAB_BAR_BORDER_WIDTH;

export default function TabBar({

}: TabBarProps): React.ReactElement
{
    const theme = useTheme();

    return (
        <AppBar 
            position="fixed" 
            role="banner"
            sx={{
                backgroundColor: theme.palette.background.default,
                top: 0,
                left: 0,
            }}
        >
            {/* Draggable region */}
            <Box
                data-tauri-drag-region
                sx={{
                    width: "100vw",
                    height: theme.spacing(TAB_BAR_HEIGHT),
                    position: "absolute",
                    top: 0,
                    left: 0
                }}
            />
            <Box
                sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    display: "flex",
                    width: theme.spacing(TAB_BAR_HEIGHT),
                    height: theme.spacing(TAB_BAR_HEIGHT),
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <AscribeIcon />
            </Box>
            <NavButtons 
                left={theme.spacing(BUTTON_SIZE + BUTTON_PADDING * 2)}
            />
            <TabBarTabs 
                width={`calc(100vw - ${theme.spacing(BUTTON_SIZE * 6 + BUTTON_PADDING * 12 + 10)})`} 
                left={theme.spacing(BUTTON_SIZE * 3 + BUTTON_PADDING * 7)}
            />
            <WindowControlButtons />
        </AppBar>
    )
}