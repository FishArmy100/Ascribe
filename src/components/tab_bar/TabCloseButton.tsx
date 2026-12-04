import React, { useCallback, useMemo } from "react";
import * as images from "@assets"
import { alpha, Box, useTheme } from "@mui/material";
import { BUTTON_PADDING, BUTTON_SIZE } from "@components/core/ImageButton";
import { play_sfx } from "@interop/sfx";
import { use_app_i18n } from "@components/providers/LanguageProvider";
import __t from "@fisharmy100/react-auto-i18n";
import Tooltip from "@components/core/Tooltip";

export type TabCloseButtonProps = {
    on_close: () => void
}

export default function TabCloseButton({
    on_close
}: TabCloseButtonProps): React.ReactElement
{
    const i18n = use_app_i18n();
    const strings = useMemo(() => ({
        tooltip: __t("tab_bar.tooltips.close_tab", "Close Tab"),
    }), [i18n]);

    const handle_close = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        play_sfx("click");
        on_close();
    }, [on_close])
    const theme = useTheme();

    return (
        <Tooltip
            tooltip={strings.tooltip}
        >
            <Box
                sx={{
                    position: "absolute",
                    width: theme.spacing(BUTTON_SIZE / 2),
                    height: theme.spacing(BUTTON_SIZE / 2),
                    borderRadius: theme.spacing(BUTTON_SIZE / 2),
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    backgroundColor: alpha(theme.palette.error.main, 0.0),
                    right: theme.spacing(BUTTON_SIZE / 4 - BUTTON_PADDING),
                    transition: "background-color 0.3s ease",
            
                    "&:hover": {
                        backgroundColor: alpha(theme.palette.error.main, 1.0),
                    },
                }}
                onClick={handle_close}
            >
                <img
                    src={images.x_mark}
                    style={{
                        width: theme.spacing(BUTTON_SIZE / 4),
                        height: theme.spacing(BUTTON_SIZE / 4),
                    }}
                />
            </Box>
        </Tooltip>
    )
}