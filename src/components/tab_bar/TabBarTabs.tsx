import { DndContext, PointerSensor, useSensor, useSensors, DragEndEvent, ClientRect, Active, Over, DragOverlay, DragMoveEvent, DragStartEvent } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy, arrayMove, useSortable } from "@dnd-kit/sortable";
import { restrictToParentElement } from "@dnd-kit/modifiers";
import { CSS, Transform } from "@dnd-kit/utilities";
import TabBarTab from "./TabBarTab";
import { Box, useTheme } from "@mui/material";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { TAB_BAR_HEIGHT } from "./TabBar";
import { use_view_history } from "@components/providers/ViewHistoryProvider";
import { use_get_view_history_entry_title } from "@interop/view_history";
import { play_sfx } from "@interop/sfx";
import NewTabButton from "./NewTabButton";
import { transform } from "framer-motion";

export type TabInfo = { index: number, title: string };

function SortableTab({ tab, selected, on_select, on_close }: {
    tab: TabInfo, 
    selected: boolean, 
    on_select: (index: number) => void,
    on_close: ((index: number) => void) | null,
}): React.ReactElement
{
    const { setNodeRef, attributes, listeners, transform, transition, isDragging } =
        useSortable({ id: tab.index });

    return (
        <TabBarTab
            ref={setNodeRef}
            {...attributes}
            {...listeners}
            style={{ 
                transform: CSS.Translate.toString(transform), 
                transition,
                opacity: isDragging ? 0 : 1,
            }}
            title={tab.title}
            selected={selected}
            dragging={isDragging}
            on_click={() => on_select(tab.index)}
            on_close={on_close ? () => on_close(tab.index) : null}
            display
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

    const [selected, set_selected] = useState(view_history.selected_tab);
    
    const [dragging, set_dragging] = useState<number | null>(null);

    useEffect(() => {
        set_selected(view_history.selected_tab);
    }, [set_selected, view_history.selected_tab])

    const tabs: TabInfo[] = useMemo(() => {
        return view_history.get_window_tabs().map((tab, i) => ({
            index: i,
            title: get_entry_title(tab)
        }))
    }, [view_history]);

    // Optimistic local order; the backend remains the source of truth.
    const [order, set_order] = React.useState<TabInfo[]>(tabs);
    React.useEffect(() => set_order(tabs), [tabs]);   // re-sync when the backend pushes changes

    const sensors = useSensors(
        // Must move 6px before a drag starts, so plain clicks still select the tab
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
    );

    const on_drag_end = useCallback(async ({ active, over }: DragEndEvent) => {
        if (is_outside_window(active.rect.current.translated) && view_history.get_window_tabs().length > 1)
        {
            const index = order.findIndex(t => t.index === active.id);
            await view_history.window_from_tab(index);
            await view_history.close_tab(index);
        }
        else if (over && active.id !== over.id) 
        {
            const from = order.findIndex(t => t.index === active.id);
            const to = order.findIndex(t => t.index === over.id);

            const new_order = arrayMove(order, from, to)

            set_order(new_order);

            const reordered = await view_history.swap_tabs(from, to);
            if (!reordered) {
                set_order(order);
                console.error("Failed to reorder tabs: the backend rejected the tab indices.");
            }
        }

        set_dragging(null);
    }, [view_history, order]);

    const on_drag_start = useCallback(({ active }: DragStartEvent) => {
        const index = order.findIndex(t => t.index === active.id);
        set_dragging(index);
    }, [set_dragging, order])

    const on_select = useCallback((tab: number) => {
        if (view_history.selected_tab !== tab)
        {
            play_sfx("toggle_panel");
        }
        view_history.set_selected_tab(tab);
        set_selected(tab);
    }, [view_history]);

    const on_close = useCallback((tab: number) => {
        view_history.close_tab(tab);
    }, [view_history]);

    const create_new_tab = useCallback(() => {
        /// Update the frontend in anticipation of the updated backend
        const new_tab: TabInfo = {
            index: order.length,
            title: order[selected].title,
        };
        const new_order = [...order, new_tab];
        set_order(new_order);
        set_selected(new_tab.index);
        
        // Then update the backend
        view_history.new_tab(view_history.get_current()).then(tab => {
            view_history.set_selected_tab(tab);
        });
    }, [view_history, order]);

    return (
        <DndContext
            sensors={sensors}
            modifiers={[lock_horizontal_till_torn]}
            onDragEnd={on_drag_end}
            onDragStart={on_drag_start}
        >
            <SortableContext 
                items={order.map(t => t.index)} 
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
                    }}
                >
                    {order.map(tab => (
                        <SortableTab
                            key={tab.index}
                            tab={tab}
                            selected={tab.index === selected}
                            on_select={on_select}
                            on_close={view_history.get_window_tabs().length > 1 ? on_close : null}
                        />
                    ))}
                    <NewTabButton 
                        on_click={create_new_tab}
                    />
                </Box>
            </SortableContext>
            <DragOverlay dropAnimation={null}>
                {dragging !== null && (
                    <TabBarTab
                        title={order[dragging]?.title}
                        selected={dragging === selected}
                        on_click={() => {}}
                        on_close={null}
                        display={true}
                    />
                )}
            </DragOverlay>
        </DndContext>
    );
}

const TEAR_THRESHOLD: number = 40;
function lock_horizontal_till_torn(args: {
    activatorEvent: Event | null;
    active: Active | null;
    activeNodeRect: ClientRect | null;
    draggingNodeRect: ClientRect | null;
    containerNodeRect: ClientRect | null;
    over: Over | null;
    overlayNodeRect: ClientRect | null;
    scrollableAncestors: Element[];
    scrollableAncestorRects: ClientRect[];
    transform: Transform;
    windowRect: ClientRect | null;
}): Transform
{
    if (is_detached(args.transform))
    {
        return args.transform;
    }

    return { ...args.transform, y: 0 };
}

function is_detached(transform: Transform | null): boolean
{
    if (!transform)
    {
        return false;
    }

    return Math.abs(transform.y) > TEAR_THRESHOLD
}

function is_outside_window(rect: ClientRect | null): boolean
{
    if (!rect)
    {
        return false;
    }

    return (
        rect.right < 0 ||
        rect.bottom < 0 ||
        rect.top > window.innerHeight ||
        rect.left > window.innerWidth
    )
}
