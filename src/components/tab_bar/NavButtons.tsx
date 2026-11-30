import { use_app_i18n } from "@components/providers/LanguageProvider";
import { use_view_history } from "@components/providers/ViewHistoryProvider";
import __t from "@fisharmy100/react-auto-i18n";
import { Stack, useTheme } from "@mui/material";
import { UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import * as images from "@assets"
import ImageButton, { BUTTON_PADDING } from "@components/core/ImageButton";
import { TAB_BAR_BORDER_WIDTH, TAB_BAR_HEIGHT } from "./TabBar";

export type NavButtonsProps = {
    left: string
}

export default function NavButtons({
    left
}: NavButtonsProps): React.ReactElement
{
    const theme = useTheme();
    const [is_maximized, set_is_maximized] = useState(false)

    const view_history = use_view_history();
    
    const i18n = use_app_i18n();
    const strings = useMemo(() => ({
        nav_back_tooltip: __t(
            "nav_buttons.tooltips.nav_back",
            "To previous page",
        ),
        nav_forward_tooltip: __t(
            "nav_buttons.tooltips.nav_forward",
            "To next page",
        ),
    }), [i18n]);

    return (
        <Stack
            data-tauri-drag-region
            sx={{
                width: "fit-content",
                height: theme.spacing(TAB_BAR_HEIGHT - TAB_BAR_BORDER_WIDTH),
                boxSizing: "border-box",
                position: "absolute",
                top: 0,
                left,
                display: "flex"
            }}
            direction="row"
        >
            <ImageButton
                image={images.arrow_turn_left}
                tooltip={strings.nav_back_tooltip}
                disabled={view_history.can_go_back}
                on_click={() => view_history.back()}
                sx={{
                    margin: theme.spacing(BUTTON_PADDING)
                }}
            />
            <ImageButton
                image={images.arrow_turn_right}
                tooltip={strings.nav_forward_tooltip}
                disabled={view_history.can_go_forward}
                on_click={() => view_history.forward()}
                sx={{
                    margin: theme.spacing(BUTTON_PADDING)
                }}
            />
        </Stack>
    )
}