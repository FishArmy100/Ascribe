import { BUTTON_SIZE } from "@components/core/ImageButton";
import { Box, Typography, useTheme } from "@mui/material";
import React from "react";

export const MAX_TAB_WIDTH: number = 24;

export type TabBarTabProps = {
    title: string,
    selected: boolean,
    dragging?: boolean,
    on_click: () => void,
} & Omit<React.HTMLAttributes<HTMLDivElement>, "onClick" | "title">;

const TabBarTab = React.forwardRef<HTMLDivElement, TabBarTabProps>(
    function TabBarTab({ title, selected, dragging, on_click, style, ...rest }, ref)
    {
        const theme = useTheme();
        const appearance_transition = theme.transitions.create(
            ["background-color", "border-bottom-color"],
            { duration: theme.transitions.duration.short }
        );
        const transition = style?.transition
            ? `${style.transition}, ${appearance_transition}`
            : appearance_transition;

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
                    justifyContent: "center",
                    overflow: "hidden",
                    borderRadius: `${theme.spacing(1)} ${theme.spacing(1)} 0 0`,
                    backgroundColor: selected ? theme.palette.primary.dark : theme.palette.primary.main,
                    
                    borderColor: theme.palette.divider,
                    borderStyle: "solid",
                    borderTopWidth: theme.spacing(1 / 8),
                    borderLeftWidth: theme.spacing(1 / 8),
                    borderRightWidth: theme.spacing(1 / 8),
                    borderBottomWidth: theme.spacing(1 / 8),
                    borderBottomColor: selected ? "transparent" : theme.palette.divider,
                    
                    cursor: dragging ? "grabbing" : "pointer",
                    opacity: dragging ? 0.8 : 1,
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
                        transition: theme.transitions.create("color", {
                            duration: theme.transitions.duration.short,
                        }),
                    }}
                >
                    {title}
                </Typography>
            </Box>
        );
    }
);

export default TabBarTab;