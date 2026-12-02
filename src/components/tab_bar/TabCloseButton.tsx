import React, { useCallback } from "react";
import * as images from "@assets"
import { alpha, Box, useTheme } from "@mui/material";
import { BUTTON_PADDING, BUTTON_SIZE } from "@components/core/ImageButton";
import { play_sfx } from "@interop/sfx";

export type TabCloseButtonProps = {
    on_close: () => void
}

export default function TabCloseButton({
    on_close
}: TabCloseButtonProps): React.ReactElement
{
    const handle_close = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        play_sfx("click");
        on_close();
    }, [on_close])
    const theme = useTheme();

    return (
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
    )
}