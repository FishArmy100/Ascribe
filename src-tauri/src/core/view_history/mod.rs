pub mod window_pos;
pub mod command;
pub mod event;

use std::{collections::HashMap, num::NonZeroU32};

use biblio_json::{core::{OsisBook, chapter_id::ChapterId}, modules::{EntryId, ModuleId}};
use serde::{Deserialize, Serialize};

use crate::{core::{utils::get_uuid}, repr::{ChapterIdJson, searching::WordSearchQueryJson}};


#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct ViewHistory
{
    windows: HashMap<String, WindowHistory>
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowHistory
{
    id: String,
    tabs: Vec<TabHistory>,
    selected_tab: u32,
}

impl WindowHistory
{
    pub fn new(id: String) -> Self 
    {
        WindowHistory {
            id,
            tabs: vec![
                TabHistory {
                    entries: vec![ViewHistoryEntry::default()],
                    index: 0,
                }
            ],
            selected_tab: 0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TabHistory
{
    entries: Vec<ViewHistoryEntry>,
    index: u32,
}

impl ViewHistory
{
    // We can do this, because we know that the BibleDisplaySettings already defaults to the KJV which has Gen 1
    pub fn new() -> Self
    {
        let mut windows = HashMap::new();
        let window_id = get_uuid();
        windows.insert(window_id.clone(), WindowHistory::new(window_id));
        
        Self 
        {
            windows
        }
    }

    pub fn get_windows(&self) -> impl Iterator<Item = &str>
    {
        self.windows.values().map(|v| v.id.as_str())
    }

    pub fn window_count(&self) -> usize
    {
        self.windows.len()
    }
    
    pub fn new_window(&mut self, entry: ViewHistoryEntry) -> String 
    {
        let id = get_uuid();
        self.windows.insert(id.clone(), WindowHistory { 
            id: id.clone(), 
            tabs: vec![TabHistory {
                entries: vec![entry],
                index: 0,
            }], 
            selected_tab: 0,
        });

        id
    }

    pub fn new_empty_window(&mut self) -> String
    {
        let id = get_uuid();
        self.windows.insert(id.clone(), WindowHistory::new(id.clone()));

        id
    }

    pub fn window_from_tab(&mut self, window_id: &str, tab_index: u32) -> Option<String>
    {
        let window = self.windows.get(window_id)?;
        let tab = window.tabs.get(tab_index as usize)?;

        let id = get_uuid();
        let mut new_window = WindowHistory::new(id.clone());
        new_window.tabs.clear();
        new_window.tabs.push(tab.clone());

        self.windows.insert(id.clone(), new_window);

        Some(id)
    }

    pub fn move_tab(&mut self, from_window: &str, tab_index: u32, to_window: &str) -> bool
    {
        if from_window == to_window {
            return true;
        }

        let [Some(from), Some(to)] = self.windows.get_disjoint_mut([from_window, to_window]) else {
            return false;
        };

        if from.tabs.len() <= tab_index as usize
        {
            return false;
        }

        let tab = from.tabs.remove(tab_index as usize);
        to.tabs.push(tab);

        if from.tabs.len() == 0
        {
            self.close_window(from_window);
        }

        true
    }

    pub fn new_tab(&mut self, window: &str, entry: ViewHistoryEntry) -> Option<u32>
    {
        let window = self.windows.get_mut(window)?;
        window.tabs.push(TabHistory {
            entries: vec![entry],
            index: 0,
        });

        Some(window.tabs.len() as u32 - 1)
    }

    pub fn set_selected_tab(&mut self, window: &str, tab_index: u32) -> bool
    {
        let Some(window) = self.windows.get_mut(window) else {
            return false;
        };

        if window.tabs.len() <= tab_index as usize
        {
            return false;
        }

        window.selected_tab = tab_index;
        true
    }

    pub fn push_entry(&mut self, window: &str, tab_index: u32, entry: ViewHistoryEntry) -> bool
    {
        let Some(window) = self.windows.get_mut(window) else {
            return false;
        };
        
        let Some(tab) = window.tabs.get_mut(tab_index as usize) else {
            return false;
        };

        tab.entries = tab.entries.iter()
            .take(tab.index as usize + 1)
            .cloned()
            .collect();
        tab.entries.push(entry);
        tab.index = tab.entries.len() as u32 - 1;
        true
    }

    pub fn back(&mut self, window: &str, tab_index: u32) -> bool
    {
        let Some(window) = self.windows.get_mut(window) else {
            return false;
        };
        
        let Some(tab) = window.tabs.get_mut(tab_index as usize) else {
            return false;
        };

        if tab.index > 0
        {
            tab.index -= 1;
            true
        }
        else 
        {
            false    
        }
    }

    pub fn forward(&mut self, window: &str, tab_index: u32) -> bool
    {
        let Some(window) = self.windows.get_mut(window) else {
            return false;
        };
        
        let Some(tab) = window.tabs.get_mut(tab_index as usize) else {
            return false;
        };

        if tab.index < tab.entries.len() as u32 - 1
        {
            tab.index += 1;
            true
        }
        else 
        {
            false    
        }
    }

    pub fn close_window(&mut self, window: &str) -> bool
    {
        self.windows.remove(window).is_some()
    }

    pub fn close_tab(&mut self, window: &str, tab_index: u32) -> bool
    {
        let Some(window) = self.windows.get_mut(window) else {
            return false;
        };

        if window.tabs.len() <= 1
        {
            return false;
        }

        if !(tab_index < window.tabs.len() as u32)
        {
            return false;
        }

        let old_tab = window.selected_tab;
        let new_tab = if old_tab == tab_index
        {
            0
        }
        else if old_tab < tab_index 
        {
            old_tab
        }
        else
        {
            old_tab - 1
        };

        window.tabs.remove(tab_index as usize);
        window.selected_tab = new_tab;
        true
    }

    pub fn swap_tabs(&mut self, window: &str, start_tab: u32, end_tab: u32) -> bool
    {
        let Some(window) = self.windows.get_mut(window) else {
            return false;
        };

        if start_tab == end_tab
        {
            return true;
        }

        if start_tab as usize >= window.tabs.len() || end_tab as usize >= window.tabs.len()
        {
            return false;
        }

        let selected_tab = window.selected_tab;
        let tab = window.tabs.remove(start_tab as usize);
        window.tabs.insert(end_tab as usize, tab);

        window.selected_tab = if selected_tab == start_tab {
            end_tab
        } 
        else if start_tab < end_tab && selected_tab > start_tab && selected_tab <= end_tab 
        {
            selected_tab - 1
        } 
        else if end_tab < start_tab && selected_tab >= end_tab && selected_tab < start_tab 
        {
            selected_tab + 1
        } 
        else 
        {
            selected_tab
        };

        true
    }

    pub fn clear_all(&mut self)
    {
        for window in self.windows.values_mut()
        {
            for tab in &mut window.tabs
            {
                let last = tab.entries.last().unwrap_or(&ViewHistoryEntry::default()).clone();
                tab.entries = vec![last];
                tab.index = 0;
            }
        }
    }

    pub fn to_last_bible_entry(&mut self, window: &str, tab_index: u32) -> bool
    {
        let Some(window) = self.windows.get_mut(window) else {
            return false;
        };
        
        let Some(tab) = window.tabs.get_mut(tab_index as usize) else {
            return false;
        };

        if let Some(index) = tab.entries.iter().enumerate().rev().find_map(|(i, e)| match e {
            ViewHistoryEntry::Chapter { .. } => Some(i),
            ViewHistoryEntry::Verse { .. } => Some(i),
            _ => None
        })
        {
            tab.index = index as u32;
        }
        else 
        {
            tab.entries.insert(0, ViewHistoryEntry::default());
        }

        true
    }
}

impl Default for ViewHistory
{
    fn default() -> Self 
    {
        Self::new()
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", tag = "type")]
pub enum EntrySelector 
{
    Page
    {
        index: u32,
    },
    Entry
    {
        id: EntryId,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case", tag = "type")]
pub enum ViewHistoryEntry
{
    Chapter
    {
        chapter: ChapterIdJson,
    },
    Verse
    {
        chapter: ChapterIdJson,
        start: NonZeroU32,
        end: Option<NonZeroU32>,
    },
    WordSearch
    {
        query: WordSearchQueryJson,
        page_index: u32,
        raw: Option<String>,
    },
    Settings,
    ModuleList,
    ModuleInspector
    {
        module: ModuleId,
        selector: Option<EntrySelector>,
    },
    ModuleWordSearch
    {
        searched_modules: Vec<ModuleId>,
        query: WordSearchQueryJson,
        raw: Option<String>,
        page_index: u32,
    },
    BiblePrinter,
    InfoPage,
}

impl Default for ViewHistoryEntry
{
    fn default() -> Self {
        let gen_1 = ChapterId {
            book: OsisBook::Gen,
            chapter: NonZeroU32::new(1).unwrap(),
        };
            
        let entry = ViewHistoryEntry::Chapter {
            chapter: gen_1.into()
        };

        entry
    }
}

#[cfg(test)]
mod tests
{
    use super::*;

    #[test]
    fn swap_tabs_moves_tabs_and_preserves_the_selected_tab()
    {
        let mut history = ViewHistory::new();
        let window_id = history.get_windows().next().unwrap().to_owned();

        history.new_tab(&window_id, ViewHistoryEntry::Settings);
        history.new_tab(&window_id, ViewHistoryEntry::InfoPage);
        history.new_tab(&window_id, ViewHistoryEntry::BiblePrinter);
        history.set_selected_tab(&window_id, 2);

        assert!(history.swap_tabs(&window_id, 0, 3));

        let window = &history.windows[&window_id];
        assert_eq!(window.tabs[0].entries[0], ViewHistoryEntry::Settings);
        assert_eq!(window.tabs[1].entries[0], ViewHistoryEntry::InfoPage);
        assert_eq!(window.tabs[2].entries[0], ViewHistoryEntry::BiblePrinter);
        assert_eq!(window.tabs[3].entries[0], ViewHistoryEntry::default());
        assert_eq!(window.selected_tab, 1);

        assert!(history.swap_tabs(&window_id, 2, 0));

        let window = &history.windows[&window_id];
        assert_eq!(window.tabs[0].entries[0], ViewHistoryEntry::BiblePrinter);
        assert_eq!(window.tabs[1].entries[0], ViewHistoryEntry::Settings);
        assert_eq!(window.tabs[2].entries[0], ViewHistoryEntry::InfoPage);
        assert_eq!(window.selected_tab, 2);
    }
}
