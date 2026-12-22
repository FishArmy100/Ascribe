import { invoke } from "@tauri-apps/api/core"
import { listen, UnlistenFn } from "@tauri-apps/api/event"

export type TransferEvent = {
    type: "started",
    source_window: string,
} |{
    type: "entered"
} |{
    type: "exited",
} |{
    type: "finished",
}

export function listen_tab_transfer_event(listener: (e: TransferEvent) => void): Promise<UnlistenFn>
{
    return listen<TransferEvent>("tab-transfer-event", e => {
        listener(e.payload)
    })
}

export async function start_transfer(window: string, tab: number, label: string)
{
    await invoke<string>("run_tab_transfer_command", {
        command: {
            type: "start",
            window_id: window,
            tab_id: tab,
            label,
        }
    });
}

export async function cancel_transfer()
{
    await invoke<string>("run_tab_transfer_command", {
        command: {
            type: "cancel",
        }
    });
}

export async function finish_transfer()
{
    await invoke<string>("run_tab_transfer_command", {
        command: {
            type: "finish",
        }
    });
}