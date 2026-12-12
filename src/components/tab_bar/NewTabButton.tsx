import { BUTTON_SIZE } from "@components/core/ImageButton";
import { use_app_i18n } from "@components/providers/LanguageProvider";
import __t from "@fisharmy100/react-auto-i18n";
import { play_sfx } from "@interop/sfx";
import { alpha, Box, useTheme } from "@mui/material";
import React, { useCallback, useMemo } from "react";
import * as images from "@assets"
import Tooltip from "@components/core/Tooltip";

export type NewTabProps = {
    on_click: () => void,
}

export default function NewTabButton({
    on_click
}: NewTabProps): React.ReactElement
{
    const i18n = use_app_i18n();
    const strings = useMemo(() => ({
        tooltip: __t("tab_bar.tooltips.new_tab", "New Tab"),
    }), [i18n]);

    const handle_click = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        play_sfx("click");
        on_click();
    }, [on_click]);
    
    const theme = useTheme();

    return (
        <Tooltip
            tooltip={strings.tooltip}
        >
            <Box
                sx={{
                    ml: theme.spacing(BUTTON_SIZE * 0.1),
                    mb: theme.spacing(BUTTON_SIZE * 0.1),
                    width: theme.spacing(BUTTON_SIZE * 0.8),
                    height: theme.spacing(BUTTON_SIZE * 0.8),
                    borderRadius: theme.spacing(BUTTON_SIZE * 0.8),
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    backgroundColor: alpha(theme.palette.primary.main, 0.0),
                    transition: "background-color 0.3s ease",
                    cursor: "pointer",
                    flexShrink: 0,
            
                    "&:hover": {
                        backgroundColor: alpha(theme.palette.primary.main, 0.5),
                    },
                }}
                onClick={handle_click}
            >
                <img
                    src={images.plus}
                    style={{
                        width: theme.spacing(BUTTON_SIZE / 2),
                        height: theme.spacing(BUTTON_SIZE / 2),
                    }}
                />
            </Box>
        </Tooltip>
    )
}