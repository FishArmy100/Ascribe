import { BUTTON_SIZE } from "@components/core/ImageButton";
import { Box, Typography, useTheme } from "@mui/material";
import React from "react";
import TabCloseButton from "./TabCloseButton";

export const MAX_TAB_WIDTH: number = 24;

export type TabBarTabProps = {
    title: string,
    selected: boolean,
    dragging?: boolean,
    on_click: () => void,
    on_close: (() => void) | null,
    display: boolean,
} & Omit<React.HTMLAttributes<HTMLDivElement>, "onClick" | "title">;

const TabBarTab = React.forwardRef<HTMLDivElement, TabBarTabProps>(
    function TabBarTab({ title, selected, dragging, on_click, on_close, style, display, ...rest }, ref)
    {
        const theme = useTheme();
        const appearance_transition = theme.transitions.create(
            ["background-color", "border-bottom-color"],
            { duration: theme.transitions.duration.short }
        );
        const transition = style?.transition
            ? `${style.transition}, ${appearance_transition}`
            : appearance_transition;

        let opacity = 1;
        if (dragging)
        {
            opacity = 0.8;
        }

        if (!display)
        {
            opacity = 0;
        }

        return (
            <Box
                ref={ref}
                {...rest}               // dnd-kit attributes + listeners land here
                style={{ ...style, transition }}
                onClick={on_click}
                sx={{
                    flex: `0 1 ${theme.spacing(MAX_TAB_WIDTH)}`,
                    minWidth: theme.spacing(5),
                    height: theme.spacing(BUTTON_SIZE),
                    px: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "left",
                    overflow: "hidden",
                    borderRadius: `${theme.spacing(1)} ${theme.spacing(1)} 0 0`,
                    backgroundColor: selected ? theme.palette.primary.dark : theme.palette.primary.main,
                    position: "relative",
                    
                    borderColor: theme.palette.divider,
                    borderStyle: "solid",
                    borderTopWidth: theme.spacing(1 / 8),
                    borderLeftWidth: theme.spacing(1 / 8),
                    borderRightWidth: theme.spacing(1 / 8),
                    borderBottomWidth: theme.spacing(1 / 8),
                    borderBottomColor: selected ? "transparent" : theme.palette.divider,
                    
                    cursor: dragging ? "grabbing" : "pointer",
                    opacity,
                    boxShadow: dragging ? theme.shadows[4] : "none",
                    zIndex: dragging ? 1 : "auto",
                    userSelect: "none",
                    touchAction: "none",
                }}
            >
                <Typography 
                    noWrap
                    color={selected ? theme.palette.getContrastText(theme.palette.primary.dark) : theme.palette.text.primary}
                    sx={{
                        width: `calc(100% - ${theme.spacing(BUTTON_SIZE / 2)})`,
                        transition: theme.transitions.create("color", {
                            duration: theme.transitions.duration.short,
                        }),
                    }}
                >
                    {title}
                </Typography>
                {on_close && <TabCloseButton 
                    on_close={on_close}
                />}
            </Box>
        );
    }
);

export default TabBarTab;