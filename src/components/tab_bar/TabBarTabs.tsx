import { DndContext, PointerSensor, useSensor, useSensors, DragEndEvent } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy, arrayMove, useSortable } from "@dnd-kit/sortable";
import { restrictToHorizontalAxis, restrictToParentElement } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import TabBarTab from "./TabBarTab";
import { Box, useTheme } from "@mui/material";
import React, { useCallback, useMemo } from "react";
import { TAB_BAR_HEIGHT } from "./TabBar";
import { use_view_history } from "@components/providers/ViewHistoryProvider";
import { use_get_view_history_entry_title } from "@interop/view_history";
import { WINDOW_ID } from "@utils/window";
import ImageButton from "@components/core/ImageButton";
import * as images from "../../assets";

export type TabInfo = { id: string, title: string };

function SortableTab({ tab, selected, on_select }: {
    tab: TabInfo, selected: boolean, on_select: (id: string) => void,
}): React.ReactElement
{
    const { setNodeRef, attributes, listeners, transform, transition, isDragging } =
        useSortable({ id: tab.id });

    return (
        <TabBarTab
            ref={setNodeRef}
            {...attributes}
            {...listeners}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            title={tab.title}
            selected={selected}
            dragging={isDragging}
            on_click={() => on_select(tab.id)}
        />
    );
}

export type TabBarTabsProps = {
    width: string,
    left: string,
}

export default function TabBarTabs({ 
    width, 
    left,
}: TabBarTabsProps)
{
    const theme = useTheme();

    const view_history = use_view_history();
    const get_entry_title = use_get_view_history_entry_title();

    const tabs: TabInfo[] = useMemo(() => {
        return view_history.get_window_tabs().map((tab, i) => ({
            id: i.toString(),
            title: get_entry_title(tab)
        }))
    }, [view_history])

    // Optimistic local order; the backend remains the source of truth.
    const [order, setOrder] = React.useState<TabInfo[]>(tabs);
    React.useEffect(() => setOrder(tabs), [tabs]);   // re-sync when the backend pushes changes

    const sensors = useSensors(
        // Must move 6px before a drag starts, so plain clicks still select the tab
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
    );

    const on_drag_end = useCallback(async ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;

        const from = order.findIndex(t => t.id === active.id);
        const to = order.findIndex(t => t.id === over.id);

        setOrder(arrayMove(order, from, to));
        
        view_history.swap_tabs(WINDOW_ID, from, to);
    }, [view_history]);

    const on_select = useCallback((id: string) => {
        const tab = Number.parseInt(id);
        view_history.set_selected_tab(tab)
    }, [view_history]);

    const create_new_tab = useCallback(async () => {
        const new_tab_index = view_history.get_window_tabs().length;
        await view_history.new_tab(view_history.get_current());
        await view_history.set_selected_tab(new_tab_index);
    }, [view_history]);

    const selected_id = `${view_history.tab_index}`;

    return (
        <DndContext
            sensors={sensors}
            modifiers={[restrictToHorizontalAxis, restrictToParentElement]}
            onDragEnd={on_drag_end}
        >
            <SortableContext 
                items={order.map(t => t.id)} 
                strategy={horizontalListSortingStrategy}
            >
                <Box
                    data-tauri-drag-region
                    sx={{
                        position: "absolute",
                        top: 0,
                        left,
                        width,
                        height: theme.spacing(TAB_BAR_HEIGHT),
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "flex-end",
                        boxSizing: "border-box",
                        overflow: "hidden",
                    }}
                >
                    {order.map(tab => (
                        <SortableTab
                            key={tab.id}
                            tab={tab}
                            selected={tab.id === selected_id}
                            on_select={on_select}
                        />
                    ))}
                    <ImageButton
                        image={images.plus}
                        tooltip={null}
                        on_click={create_new_tab}
                    />
                </Box>
            </SortableContext>
        </DndContext>
    );
}