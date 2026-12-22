use std::{thread::{self, JoinHandle}, time::Duration};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, State, WebviewWindow};

use crate::{core::{app_state::AppState, utils::{Shared, get_uuid}, view_history::{ViewHistory, event::update_view_history}}, window::spawn_window};


#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", tag = "type")]
pub enum TabTransferCommand
{
    Start
    {
        label: String,
        window_id: String,
        tab_id: u32,
    },
    Cancel,
    Finish,
}

pub const TAB_TRANSFER_EVENT_NAME: &str = "tab-transfer-event";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", tag = "type")]
pub enum TabTransferEvent
{
    Started
    {
        source_window: String,
    },
    Entered,
    Exited,
    Finished,
}

struct TabData
{
    pub label: String,
    pub window_id: String,
    pub tab_id: u32,
    pub preview_window: String,
}

type TransferThread = JoinHandle<Option<String>>;

#[derive(Clone)]
pub struct TabTransferState
{
    data: Shared<Option<TabData>>,
    thread: Shared<Option<TransferThread>>,
}

impl TabTransferState
{
    pub fn get(app: &AppHandle) -> State<'_, TabTransferState>
    {
        match app.try_state::<TabTransferState>()
        {
            Some(state) => state,
            None => {
                app.manage(TabTransferState {
                    data: Shared::new(None),
                    thread: Shared::new(None),
                });
                app.state::<TabTransferState>()
            }
        }
    }
}

#[tauri::command(rename_all = "snake_case")]
pub fn run_tab_transfer_command(
    app: AppHandle, 
    command: TabTransferCommand, 
    view_history: AppState<'_, ViewHistory>, 
    state: State<'_, TabTransferState>
)
{
    match command
    {
        TabTransferCommand::Start { label, window_id, tab_id } => start_transfer(app, state, label, window_id, tab_id),
        TabTransferCommand::Cancel => cancel_transfer(app, state),
        TabTransferCommand::Finish => finish_transfer(app, state, view_history),
    }
} 

fn start_transfer(app: AppHandle, state: State<'_, TabTransferState>, label: String, window_id: String, tab_id: u32)
{
    cancel_transfer(app.clone(), state.clone()); // cancel whatever is currently being transferred
    let id = get_uuid();

    // Tell the frontend we are starting a transfer
    app.emit(TAB_TRANSFER_EVENT_NAME, TabTransferEvent::Started { source_window: window_id.clone() }).unwrap();

    spawn_window(app.clone(), id.clone());

    state.data.set(Some(TabData { 
        label, 
        window_id, 
        tab_id, 
        preview_window: id, 
    }));
    
    let data = state.data.clone();
    let thread = get_transfer_thread(app, data);

    state.thread.set(Some(thread));
}

fn cancel_transfer(app: AppHandle, state: State<'_, TabTransferState>)
{
    if let Some(_) = state.data.get().take()
    {
        if let Some(label) = state.thread.get().take().unwrap().join().unwrap() &&
           let Some(window) = app.get_webview_window(&label)
        {
            window.emit_to(label, TAB_TRANSFER_EVENT_NAME, TabTransferEvent::Exited).unwrap()
        }
    }

    // Tell the frontend that the transfer is finished. 
    // It does not have to worry about if it was canceled or succeeded
    app.emit(TAB_TRANSFER_EVENT_NAME, TabTransferEvent::Finished).unwrap();
}

fn finish_transfer(app: AppHandle, state: State<'_, TabTransferState>, view_history: AppState<'_, ViewHistory>)
{
    // If we had some data and were hovering over a window, transfer the tab to the other window
    if let Some(data) = state.data.get().take() &&
       let Some(window_label) = state.thread.get().take().unwrap().join().unwrap()
    {
        if let Some(window) = app.get_webview_window(&window_label)
        {
            window.emit_to(&window_label, TAB_TRANSFER_EVENT_NAME, TabTransferEvent::Exited).unwrap()
        }

        update_view_history(view_history, &app, move |vh| {
            vh.move_tab(&data.window_id, data.tab_id, &window_label)
        });
    }

    // Tell the frontend that the transfer is finished. 
    // It does not have to worry about if it was canceled or succeeded
    app.emit(TAB_TRANSFER_EVENT_NAME, TabTransferEvent::Finished).unwrap();
}

fn get_transfer_thread(app: AppHandle, data: Shared<Option<TabData>>) -> TransferThread
{
    let thread = thread::spawn(move || {
        let mut selected_window: Option<String> = None;
        while data.get().is_some()
        {
            let Ok(pos) = app.cursor_position() else {
                thread::sleep(Duration::from_millis(16));
                continue;
            };

            let curser = pos.cast::<i32>();

            let selected_window_hovered =  selected_window.as_ref()
                .is_some_and(|w| 
                    app.webview_windows().get(w)
                        .is_some_and(|w| window_contains_pos(w, curser))
                );

            if !selected_window_hovered
            {
                // If there was a selected window, it is no longer being hovered so updated it
                if let Some(label) = selected_window.take() && 
                   let Some(w) = app.get_webview_window(&label)
                {
                    w.emit_to(label, TAB_TRANSFER_EVENT_NAME, TabTransferEvent::Exited).unwrap()
                }

                // See if the user is hovering over a window
                selected_window = app.webview_windows().values()
                    .find(|w| window_contains_pos(*w, curser))
                    .map(|w| w.label().to_owned());

                // If a new window is being hovered, update it
                if let Some(label) = &selected_window && 
                   let Some(w) = app.get_webview_window(label)
                {
                    w.emit_to(label, TAB_TRANSFER_EVENT_NAME, TabTransferEvent::Entered).unwrap()
                }
            }
        
            // Add a small delay so that we don't update this EVERY tick
            thread::sleep(Duration::from_millis(16));
        }

        selected_window
    });
    thread
}

fn window_contains_pos(window: &WebviewWindow, curser: PhysicalPosition<i32>) -> bool
{
    let Ok(pos) = window.inner_position() else {
        return false;
    };

    let Ok(size) = window.inner_size() else {
        return false;
    };

    if curser.x < pos.x || curser.x > pos.x + size.width as i32 
    {
        return false;
    }

    if curser.y < pos.y || curser.y > pos.y + size.height as i32 
    {
        return false;
    }

    true
}