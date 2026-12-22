import { listen_tab_transfer_event } from "@interop/transfer";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as transfer from "@interop/transfer";
import { WINDOW_ID } from "@utils/window";

export type TabTransferProviderProps = {
    children: React.ReactNode,
}

export type TabTransferContextType = {
    readonly is_targeted: boolean,
    readonly is_transferring: boolean,
    readonly is_source: boolean,

    start_transfer(tab: number, label: string): void,
    cancel_transfer(): void,
    finish_transfer(): void,
}

const TabTransferContext = createContext<TabTransferContextType | null>(null);

export default function TabTransferProvider({
    children
}: TabTransferProviderProps): React.ReactElement
{
    const [is_source, set_is_source] = useState(false);
    const [is_transferring, set_is_transferring] = useState(false);
    const [is_targeted, set_is_targeted] = useState(false);

    const start_transfer = useCallback((tab: number, label: string) => {
        transfer.start_transfer(WINDOW_ID, tab, label);
    }, []);

    const cancel_transfer = useCallback(() => {
        transfer.cancel_transfer()
    }, []);

    const finish_transfer = useCallback(() => {
        transfer.finish_transfer();
    }, [])

    useEffect(() => {
        const unlisten = listen_tab_transfer_event(e => {
            if (e.type === "started")
            {
                if (WINDOW_ID === e.source_window)
                {
                    set_is_source(true);
                }

                set_is_transferring(true);
            }
            else if (e.type === "entered")
            {
                set_is_targeted(true);
            }
            else if (e.type === "exited")
            {
                set_is_targeted(false);
            }
            else if (e.type === "finished")
            {
                set_is_source(false);
                set_is_targeted(false);
                set_is_transferring(false);
            }
            else 
            {
                console.error("Unknown transfer event", e);
            }
        })

        return () => {
            unlisten.then(u => u());
        }
    }, [set_is_source, set_is_transferring, set_is_targeted])

    
    const value = useMemo<TabTransferContextType>(() => ({
        is_source,
        is_transferring,
        is_targeted,

        start_transfer,
        cancel_transfer,
        finish_transfer,
    }), []);

    return (
        <TabTransferContext.Provider value={value}>
            {children}
        </TabTransferContext.Provider>
    )
}

export function use_transfer_context(): TabTransferContextType
{
    const context = useContext(TabTransferContext);
    if (!context)
    {
        throw new Error("use_transfer_context must be used in a TabTransferProvider context");
    }

    return context
}