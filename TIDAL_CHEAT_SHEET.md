# Tidal Web Player - DOM Element Cheat Sheet

This document contains selectors and methods for controlling the Tidal web player via JavaScript injection.

---

## TidalController Object

The `TidalController` is injected into tidal.com tabs by the Vivaldi status bar widget. It provides methods to control playback and retrieve player state.

### Location
Auto-injected into `window.TidalController` on any tidal.com webview tab.

### Methods

#### Control Methods
```javascript
TidalController.play()           // Click the play button
TidalController.pause()          // Click the pause button
TidalController.togglePlayPause() // Play if paused, pause if playing
TidalController.next()           // Skip to next track
TidalController.previous()       // Go to previous track
TidalController.seek(seconds)    // Seek to specific time in current track
TidalController.toggleFavorite() // Toggle favorite/collection status
TidalController.toggleVolume()    // Toggle volume slider visibility
```

#### State Query Methods
```javascript
TidalController.getFavoriteState() // Returns true if track is favorited
TidalController.getVolumeState()   // Returns true if volume slider is open
```

#### State Retrieval
```javascript
TidalController.getState()  // Returns current player state object
```

### getState() Return Object
```javascript
{
  isPlaying: boolean,              // Whether a track is currently playing
  currentTime: number,             // Current playback position in seconds (from <video>)
  duration: number,                // Total track duration in seconds (from <video>)
  trackTitle: string,              // Current track title
  artist: string,                  // Current artist name
  album: string,                   // Current album/playlist name
  currentTimeFormatted: string,    // Formatted current time (e.g., "1:23")
  durationFormatted: string,       // Formatted duration (e.g., "3:45")
  artworkUrl: string,             // URL to album artwork image
  isFavorite: boolean,             // Whether current track is in collection/favorited
  isVolumeOpen: boolean            // Whether volume slider is currently visible
}
```

### Element Selectors Used by getState()
```javascript
// Video element (for playback state and time)
document.querySelector('video')

// Track information
document.querySelector('[data-test="footer-track-title"] a')          // Track title
document.querySelector('[data-test="grid-item-detail-text-title-artist"]') // Artist
document.querySelector('[data-test="playing-from-links"]')            // Album/playlist

// Time displays
document.querySelector('[data-test="current-time"]')                  // Current time text
document.querySelector('[data-test="duration"]')                      // Duration text

// Artwork
document.querySelector('[data-test="current-media-imagery"] img')    // Album art
```

---

## Currently Implemented Controls

These controls are currently used by the status bar widget:

| Control | data-test Selector | Description |
|---------|-------------------|-------------|
| Play | `[data-test="play"]` | Start playback |
| Pause | `[data-test="pause"]` | Pause playback |
| Next | `[data-test="next"]` | Skip to next track |
| Previous | `[data-test="previous"]` | Go to previous track |
| Favorite | `[data-test="footer-favorite-button"]` | Toggle track in collection (♡/♥) |
| Volume | `[data-test="volume"]` | Toggle volume slider visibility (🔊) |

---

## Available Controls (Not Yet Implemented)

These controls were discovered and can be added to future versions:

### Playback Mode Controls
| Control | data-test Selector | aria-checked Attribute | Description |
|---------|-------------------|----------------------|-------------|
| Shuffle | `[data-test="shuffle"]` | "true"/"false" | Toggle shuffle mode |
| Repeat | `[data-test="repeat"]` | "true"/"false" | Toggle repeat mode |

### Volume Control
| Control | data-test Selector | Description |
|---------|-------------------|-------------|
| Volume | `[data-test="volume"]` | Volume slider button (✓ IMPLEMENTED) |

### Track Actions
| Control | data-test Selector | aria-label | Description |
|---------|-------------------|------------|-------------|
| Favorite (Footer) | `[data-test="footer-favorite-button"]` | "Add to My Collection" or "Remove from My Collection" | Toggle track in collection (✓ IMPLEMENTED) |
| Now Playing Favorite | `[data-test="now-playing-favorite-button"]` | "Add to My Collection" | Favorite from now playing screen |

### UI Controls
| Control | data-test Selector | aria-label | Description |
|---------|-------------------|------------|-------------|
| Play Queue | `[data-test="play-queue-button"]` | "Play queue" | Open play queue panel |
| Toggle Now Playing | `[data-test="player-details-toggle-now-playing"]` | "toggle now playing screen" | Show/hide now playing overlay |
| Media Quality | `[data-test="media-state-high"]` | Contains "High" text | Quality settings button |

### Context Menus
| Control | data-test Selector | Description |
|---------|-------------------|-------------|
| Footer Context Menu | `[data-test="footer-context-menu"]` | Options menu in footer |
| Now Playing Context Menu | `[data-test="now-playing-context-menu"]` | Options in now playing view |

---

## Vivaldi Webview Integration

### IMPORTANT: Where to Run Commands

**Vivaldi UI DevTools (F12 from Vivaldi window)**: 
- Use `webview.executeScript()` to run commands in Tidal webviews
- Access TidalController methods via injected code

**Tidal DevTools (F12 from Tidal tab)**:
- Run `document.querySelector()` and direct DOM queries
- Test selectors and inspect elements
- TidalController is already available

### Executing JavaScript in Tidal Webviews
```javascript
// Find Tidal webview
const tidalWebview = Array.from(document.querySelectorAll('webview')).find(wv => 
    wv.getAttribute('src') && wv.getAttribute('src').includes('tidal.com')
);

// Execute script and get results
webview.executeScript({ code: 'document.title' }, (results) => {
    console.log('Tidal tab title:', results[0]);
});

// IMPORTANT: executeScript uses callbacks, not promises
// results[0] contains the actual return value
// Do NOT use .then() - use callback function instead
```

---

## Play Queue Integration

### Queue Item Selectors (PROVEN WORKING)
```javascript
// The ONLY reliable selector for play queue items
document.querySelectorAll('[data-test="playqueue-item"]')

// Get queue item details
const queueItems = document.querySelectorAll('[data-test="playqueue-item"]');
Array.from(queueItems).map((item, index) => {
    const titleEl = item.querySelector('[data-test="playqueue-item-title"]');
    const artistEls = item.querySelectorAll('[data-test="grid-item-detail-text-title-artist"]');
    const imgEl = item.querySelector('img');
    const isNowPlaying = item.querySelector('[data-test="nowplaying-icon"]') !== null;
    
    return {
        index,
        title: titleEl?.textContent?.trim() || '',
        artist: Array.from(artistEls).map(a => a.textContent.trim()).join(', '),
        artwork: imgEl?.src || '',
        isNowPlaying,
        element: item // Keep reference for click functionality
    };
});
```

### Jumping to Specific Queue Tracks
```javascript
// Click a specific queue item to jump to it
function jumpToQueueTrack(index) {
    const queueItems = document.querySelectorAll('[data-test="playqueue-item"]');
    
    if (queueItems.length > index && queueItems[index]) {
        const targetItem = queueItems[index];
        
        // Try clicking the item itself first
        if (typeof targetItem.click === 'function') {
            targetItem.click();
            return true;
        }
        
        // Fallback: click the title within the item
        const titleEl = targetItem.querySelector('[data-test="playqueue-item-title"]');
        if (titleEl && typeof titleEl.click === 'function') {
            titleEl.click();
            return true;
        }
        
        // Fallback: click any button within the item
        const playButton = targetItem.querySelector('button, [role="button"]');
        if (playButton && typeof playButton.click === 'function') {
            playButton.click();
            return true;
        }
    }
    
    return false;
}
```

### Queue UI Controls
```javascript
// Open play queue sidebar
document.querySelector('[data-test="play-queue-button"]')?.click();

// Clear play queue
document.querySelector('[data-test="nowplaying-playqueue-clear"]')?.click();

// Save queue as playlist
document.querySelector('[data-test="nowplaying-playqueue-save"]')?.click();
```

---

## Shuffle/Repeat State Detection

### Shuffle Button State
```javascript
// Shuffle button element
const shuffleBtn = document.querySelector('[data-test="shuffle"]');

// Check if shuffle is ON (has active styling)
const isShuffleOn = shuffleBtn && shuffleBtn.classList.contains('active');

// Toggle shuffle
shuffleBtn?.click();
```

### Repeat Button States (3 states!)
```javascript
// Repeat button element
const repeatBtn = document.querySelector('[data-test="repeat"]');

// Check repeat state via title attribute
const title = repeatBtn?.title || '';
let repeatState = 'off';
if (title === 'Repeat one') {
    repeatState = 'repeat-one';
} else if (title === 'Repeat') {
    repeatState = 'repeat-all';
}

// Toggle repeat (cycles through: off → repeat-all → repeat-one → off)
repeatBtn?.click();
```

### Visual Indicators for Repeat States
```css
/* Repeat ON state - white square background */
#tidal-repeat.active {
    background-color: rgba(255, 255, 255, 0.14);
    border-radius: 2px;
}

/* Repeat ONE state - brighter background with "1" badge */
#tidal-repeat.repeat-one {
    background-color: rgba(255, 255, 255, 0.2);
    border-radius: 2px;
}

#tidal-repeat.repeat-one::after {
    content: "1";
    position: absolute;
    top: -2px;
    right: -2px;
    font-size: 8px;
    font-weight: bold;
    color: var(--colorFg);
    background: var(--colorBg);
    border-radius: 50%;
    width: 10px;
    height: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
}
```

---

## Status Bar Widget Implementation

### Widget Structure
```javascript
// Create status bar widget container
const widget = document.createElement('div');
widget.id = 'tidal-statusbar-widget';
widget.className = 'tidal-statusbar-widget';

// Add to Vivaldi status bar
const statusBar = document.querySelector('.toolbar.toolbar-statusbar');
if (statusBar) {
    statusBar.appendChild(widget);
}
```

### Button Styling (20x20 squares)
```css
.tidal-statusbar-btn {
    background: none;
    border: none;
    color: inherit;
    cursor: pointer;
    padding: 0;
    font-size: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    position: relative;
}

/* Active state highlight - neat square */
.tidal-statusbar-btn.active {
    background-color: rgba(255, 255, 255, 0.14);
    border-radius: 2px;
}
```

### Feather Icons Integration
```javascript
// Use feather icons for buttons
const buttonHTML = `
    <button class="tidal-statusbar-btn" title="Play Queue">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="21" x2="3" y1="6" y2="6"></line>
            <line x1="21" x2="3" y1="10" y2="10"></line>
            <line x1="21" x2="3" y1="14" y2="14"></line>
            <line x1="21" x2="3" y1="18" y2="18"></line>
        </svg>
    </button>
`;
```

### Popup Positioning (avoid tab bar overlap)
```css
/* Position popup to avoid covering tab bar */
.tidal-queue-popup {
    position: absolute;
    bottom: 100%;
    right: 33px; /* Shift left to avoid tab bar */
    background: var(--colorBg);
    border: 1px solid var(--colorBorder);
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    max-height: 400px;
    width: 320px; /* Fixed width, not full width */
    z-index: 1000;
    display: none;
    overflow: hidden;
}
```

---

## Search Integration

### CRITICAL: Search Triggering Behavior

**The search popover is React-controlled and ONLY responds to trusted user input:**

1. ✅ **WORKS**: User typing directly in TIDAL page
2. ✅ **WORKS**: `webview.executeScript()` from Vivaldi UI (treated as trusted)
3. ❌ **FAILS**: Programmatic events in TIDAL console (not trusted by React)
4. ❌ **FAILS**: `dispatchEvent()` from TIDAL DevTools

**Correct way to trigger search from Vivaldi extension:**
```javascript
// From Vivaldi UI console (NOT Tidal console)
const webview = document.querySelector('webview[src*="tidal.com"]');
webview.executeScript({
    code: `
        (function() {
            const input = document.querySelector('[data-test="search-popover-search-field"]');
            input.click();
            input.focus();
            input.value = 'radiohead';
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
            return 'Search triggered';
        })()
    `
});
```

### Search Interface Selectors

```javascript
// Search input (always exists in DOM)
const searchInput = document.querySelector('[data-test="search-popover-search-field"]');

// Search container (gets _active class when search is open)
const searchContainer = document.querySelector('[data-test="search-popover-container"]');
const isSearchActive = searchContainer?.classList.contains('_active_5dd5be1');

// Search popover (ONLY exists when search results are showing)
const searchPopover = document.querySelector('[data-test="search-popover-popover"]');
// Returns null when search is closed!
```

### Search Result Selectors (PROVEN WORKING)

**IMPORTANT**: Each result has 3 DOM elements with similar data-test attributes:
- `artist-direct-hit-12345` - The main container (USE THIS)
- `artist-direct-hit-12345--play-button` - The play button child
- `artist-direct-hit-12345--context-menu-button` - The menu button child

**Always exclude the child elements:**

```javascript
// Artist results (correct selector)
const artists = document.querySelectorAll(
    '[data-test^="artist-direct-hit-"]:not([data-test$="--play-button"]):not([data-test$="--context-menu-button"])'
);

// Track results (correct selector)  
const tracks = document.querySelectorAll(
    '[data-test^="track-direct-hit-"]:not([data-test$="--play-button"]):not([data-test$="--context-menu-button"])'
);
```

### Extract Search Results Data

```javascript
// Get all search results from active popover
function getSearchResults() {
    const popover = document.querySelector('[data-test="search-popover-popover"]');
    if (!popover) return { artists: [], tracks: [] };
    
    // Artist results
    const artistResults = Array.from(
        popover.querySelectorAll('[data-test^="artist-direct-hit-"]:not([data-test$="--play-button"]):not([data-test$="--context-menu-button"])')
    ).map(el => ({
        type: 'artist',
        dataTest: el.getAttribute('data-test'),
        name: el.querySelector('a')?.textContent,
        url: el.querySelector('a')?.href,
        artwork: el.querySelector('img')?.src
    }));
    
    // Track results
    const trackResults = Array.from(
        popover.querySelectorAll('[data-test^="track-direct-hit-"]:not([data-test$="--play-button"]):not([data-test$="--context-menu-button"])')
    ).map(el => ({
        type: 'track',
        dataTest: el.getAttribute('data-test'),
        title: el.querySelector('a')?.textContent,
        artist: Array.from(el.querySelectorAll('[data-test="grid-item-detail-text-title-artist"]')).map(a => a.textContent).join(', '),
        url: el.querySelector('a')?.href,
        artwork: el.querySelector('img')?.src
    }));
    
    return { artists: artistResults, tracks: trackResults };
}
```

### Playing Search Results

**Different behavior for tracks vs artists:**

```javascript
// For TRACKS: Click the play button to start playback
function playTrack(dataTest) {
    const playBtn = document.querySelector(`[data-test="${dataTest}--play-button"]`);
    if (playBtn) {
        playBtn.click(); // Starts playing immediately
        return true;
    }
    return false;
}

// For ARTISTS: Click play button THEN navigate to page
function playArtist(dataTest) {
    const playBtn = document.querySelector(`[data-test="${dataTest}--play-button"]`);
    const link = document.querySelector(`[data-test="${dataTest}"] a`);
    
    // Start music playing
    if (playBtn) playBtn.click();
    
    // Navigate to artist page after short delay
    setTimeout(() => {
        if (link) link.click();
    }, 300);
}
```

### Search Implementation Notes

- **Minimum query length**: 2 characters before search triggers
- **Delay before fetching**: 500ms delay after triggering to allow results to load
- **Dynamic popover**: The `[data-test="search-popover-popover"]` element is created/destroyed dynamically
- **Event listeners**: `getEventListeners()` shows only "invalid" - React handles all interactions internally
- **Container active state**: `_active_5dd5be1` class is added to container when search is active

---

## Complete Button Map from tidal.com

All buttons discoverable via:
```javascript
Array.from(document.querySelectorAll('button')).map(b => ({
    text: b.textContent.trim(),
    'aria-label': b.getAttribute('aria-label'),
    title: b.title,
    'data-test': b.getAttribute('data-test')
}))
```

[
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "sidebar-menu-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "sidebar-playlists-context-menu"
    },
    {
        "text": "",
        "aria-label": "Back",
        "title": "Back",
        "data-test": null
    },
    {
        "text": "",
        "aria-label": "Next",
        "title": "Next",
        "data-test": null
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": null,
        "data-test": "header-profile-menu-button"
    },
    {
        "text": "",
        "aria-label": "New updates",
        "title": "New updates",
        "data-test": "feed-bell"
    },
    {
        "text": "Play",
        "aria-label": null,
        "title": null,
        "data-test": "play-all"
    },
    {
        "text": "Shuffle",
        "aria-label": null,
        "title": null,
        "data-test": "shuffle-all"
    },
    {
        "text": "Follow",
        "aria-label": null,
        "title": null,
        "data-test": "favorite-button"
    },
    {
        "text": "Share",
        "aria-label": null,
        "title": null,
        "data-test": "share-button"
    },
    {
        "text": "More",
        "aria-label": null,
        "title": null,
        "data-test": "more-button"
    },
    {
        "text": "Play",
        "aria-label": null,
        "title": null,
        "data-test": "play-all-scrolled"
    },
    {
        "text": "Shuffle",
        "aria-label": null,
        "title": null,
        "data-test": "shuffle-all-scrolled"
    },
    {
        "text": "Follow",
        "aria-label": null,
        "title": null,
        "data-test": "favorite-button"
    },
    {
        "text": "Share",
        "aria-label": null,
        "title": null,
        "data-test": "share-button"
    },
    {
        "text": "More",
        "aria-label": null,
        "title": null,
        "data-test": "more-button"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": null,
        "data-test": "image-container-track-444393054"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "tracklist-id-444393054-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to playlist",
        "title": "Add to playlist",
        "data-test": "tracklist-add-to-playlist"
    },
    {
        "text": "",
        "aria-label": "Remove from My Collection",
        "title": "Remove from My Collection",
        "data-test": "tracklist-save-item-444393054"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": null,
        "data-test": "image-container-track-446433237"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "tracklist-id-446433237-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to playlist",
        "title": "Add to playlist",
        "data-test": "tracklist-add-to-playlist"
    },
    {
        "text": "",
        "aria-label": "Remove from My Collection",
        "title": "Remove from My Collection",
        "data-test": "tracklist-save-item-446433237"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": null,
        "data-test": "image-container-track-417695836"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "tracklist-id-417695836-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to playlist",
        "title": "Add to playlist",
        "data-test": "tracklist-add-to-playlist"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "tracklist-save-item-417695836"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": null,
        "data-test": "image-container-track-444393056"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "tracklist-id-444393056-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to playlist",
        "title": "Add to playlist",
        "data-test": "tracklist-add-to-playlist"
    },
    {
        "text": "",
        "aria-label": "Remove from My Collection",
        "title": "Remove from My Collection",
        "data-test": "tracklist-save-item-444393056"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button-417714242"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "album-id-417714242-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "favorite-button-417714242"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button-417695820"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "album-id-417695820-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "favorite-button-417695820"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button-417697116"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "album-id-417697116-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "favorite-button-417697116"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button-446433230"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "album-id-446433230-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "favorite-button-446433230"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button-444393051"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "album-id-444393051-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "favorite-button-444393051"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": null,
        "data-test": "image-container-track-446433237"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "tracklist-id-446433237-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to playlist",
        "title": "Add to playlist",
        "data-test": "tracklist-add-to-playlist"
    },
    {
        "text": "",
        "aria-label": "Remove from My Collection",
        "title": "Remove from My Collection",
        "data-test": "tracklist-save-item-446433237"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": null,
        "data-test": "image-container-track-417695836"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "tracklist-id-417695836-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to playlist",
        "title": "Add to playlist",
        "data-test": "tracklist-add-to-playlist"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "tracklist-save-item-417695836"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": null,
        "data-test": "image-container-track-417714244"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "tracklist-id-417714244-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to playlist",
        "title": "Add to playlist",
        "data-test": "tracklist-add-to-playlist"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "tracklist-save-item-417714244"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": null,
        "data-test": "image-container-track-417697117"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "tracklist-id-417697117-context-menu-button"
    },
    {
        "text": "",
        "aria-label": "Add to playlist",
        "title": "Add to playlist",
        "data-test": "tracklist-add-to-playlist"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "tracklist-save-item-417697117"
    },
    {
        "text": "",
        "aria-label": "toggle now playing screen",
        "title": null,
        "data-test": "player-details-toggle-now-playing"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "footer-favorite-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "footer-context-menu"
    },
    {
        "text": "",
        "aria-label": "Shuffle",
        "title": "Shuffle",
        "data-test": "shuffle"
    },
    {
        "text": "",
        "aria-label": "Previous",
        "title": "Previous",
        "data-test": "previous"
    },
    {
        "text": "",
        "aria-label": "Pause",
        "title": "Pause",
        "data-test": "pause"
    },
    {
        "text": "",
        "aria-label": "Next",
        "title": "Next",
        "data-test": "next"
    },
    {
        "text": "",
        "aria-label": "Repeat",
        "title": "Repeat",
        "data-test": "repeat"
    },
    {
        "text": "High",
        "aria-label": null,
        "title": "Settings",
        "data-test": "media-state-high"
    },
    {
        "text": "",
        "aria-label": "Volume",
        "title": "Volume",
        "data-test": "volume"
    },
    {
        "text": "",
        "aria-label": "Play queue",
        "title": "Play queue",
        "data-test": "play-queue-button"
    },
    {
        "text": "",
        "aria-label": "toggle now playing screen",
        "title": null,
        "data-test": "mp-toggle-now-playing"
    },
    {
        "text": "",
        "aria-label": "Add to My Collection",
        "title": "Add to My Collection",
        "data-test": "now-playing-favorite-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "now-playing-context-menu"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "play-queue-item-context-menu"
    },
    {
        "text": "",
        "aria-label": null,
        "title": "Remove",
        "data-test": "remove-button"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "play-queue-item-context-menu"
    },
    {
        "text": "",
        "aria-label": null,
        "title": "Remove",
        "data-test": "remove-button"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "play-queue-item-context-menu"
    },
    {
        "text": "",
        "aria-label": null,
        "title": "Remove",
        "data-test": "remove-button"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "play-queue-item-context-menu"
    },
    {
        "text": "",
        "aria-label": null,
        "title": "Remove",
        "data-test": "remove-button"
    },
    {
        "text": "",
        "aria-label": "Play",
        "title": "Play",
        "data-test": "play-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "play-queue-item-context-menu"
    },
    {
        "text": "",
        "aria-label": null,
        "title": "Remove",
        "data-test": "remove-button"
    },
    {
        "text": "",
        "aria-label": "Show options",
        "title": "Show options",
        "data-test": "play-queue-item-context-menu"
    },
    {
        "text": "",
        "aria-label": "Create new playlist",
        "title": null,
        "data-test": "nowplaying-playqueue-save"
    },
    {
        "text": "",
        "aria-label": "Clear play queue",
        "title": null,
        "data-test": "nowplaying-playqueue-clear"
    }
]