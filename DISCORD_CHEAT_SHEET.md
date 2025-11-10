# Discord Web App - DOM Element Cheat Sheet

This document contains selectors and methods for controlling Discord web app via JavaScript injection.

---

## DiscordController Object

The `DiscordController` is injected into discord.com/channels tabs by Vivaldi status bar widget. It provides methods to control voice settings and retrieve user state.

### Location
Auto-injected into `window.DiscordController` on any discord.com/channels webview tab.

### Methods

#### Control Methods
```javascript
DiscordController.toggleMute()    // Click mute button
DiscordController.toggleDeafen()  // Click deafen button
```

#### State Retrieval
```javascript
DiscordController.getState()  // Returns current user state object
```

### getState() Return Object
```javascript
{
  userStatus: string,              // 'online', 'idle', 'dnd', 'offline'
  voiceChannel: string,           // Current voice channel name (null if not connected)
  isMuted: boolean,              // Whether user is muted
  isDeafened: boolean,           // Whether user is deafened
  isConnected: boolean            // Whether user is connected to voice
}
```

---

## Element Selectors Used by getState()

### User Status Indicator
```javascript
// Status indicator rect element
document.querySelector('rect[mask*="status-"]')

// Extract status from mask attribute
const mask = document.querySelector('rect[mask*="status-"]')?.getAttribute('mask');
if (mask.includes('status-dnd')) status = 'dnd';
else if (mask.includes('status-online')) status = 'online';
else if (mask.includes('status-idle')) status = 'idle';
else if (mask.includes('status-offline')) status = 'offline';
```

**Status Colors:**
- `#d83a42` - DND (red)
- `#43a25a` - Online (green) 
- `#FAA81A` - Idle (yellow)
- `#747F8D` - Offline (gray)

### Voice Channel Information
```javascript
// Voice channel container
document.querySelector('.channel_e131a9')

// Voice channel name text
document.querySelector('.channel_e131a9 .lineClamp1__4bd52')?.textContent
// Returns: "General / Test Server"
```

### Voice Connection Status
```javascript
// Connection status text
document.querySelector('.rtcConnectionStatusLabel__06d62')?.textContent
// Returns: "Voice DetailsVoice Connected"
```

### Mute/Deafen Controls
```javascript
// Mute button and state
document.querySelector('button[aria-label="Mute"]')
document.querySelector('button[aria-label="Mute"]')?.getAttribute('aria-checked')
// Returns: "true" when muted, "false" when unmuted

// Deafen button and state  
document.querySelector('button[aria-label="Deafen"]')
document.querySelector('button[aria-label="Deafen"]')?.getAttribute('aria-checked')
// Returns: "true" when deafened, "false" when not deafened
```

---

## Button Map from discord.com/channels

All buttons discoverable via:
```javascript
Array.from(document.querySelectorAll('button')).map(b => ({
    text: b.textContent.trim(),
    'aria-label': b.getAttribute('aria-label'),
    'aria-checked': b.getAttribute('aria-checked'),
    classes: b.className
}))
```

### Voice Controls (PROVEN WORKING)
| Control | aria-label Selector | aria-checked Attribute | Description |
|---------|-------------------|----------------------|-------------|
| Mute | `button[aria-label="Mute"]` | "true"/"false" | Toggle microphone mute (✓ Discord + Vivaldi console tested) |
| Deafen | `button[aria-label="Deafen"]` | "true"/"false" | Toggle deafen (mute output) (✓ Discord + Vivaldi console tested) |
| Disconnect | `button[aria-label="Disconnect"]` | null | Disconnect from voice channel |

### Voice Channel Controls
| Control | Selector | Description |
|---------|-----------|-------------|
| Voice Channel Name | `.channel_e131a9 .lineClamp1__4bd52` | Current voice channel text |
| Connection Status | `.rtcConnectionStatusLabel__06d62` | "Voice Connected" status text |

### Status Indicator
| Control | Selector | Description |
|---------|-----------|-------------|
| User Status | `rect[mask*="status-"]` | Status indicator with mask attribute |
| Status Detection | `rect[mask*="status-"]?.getAttribute('mask')` | Extract status from mask URL |

---

## Vivaldi Webview Integration

### IMPORTANT: Where to Run Commands

**Vivaldi UI DevTools (F12 from Vivaldi window)**: 
- Use `webview.executeScript()` to run commands in Discord webviews
- Access DiscordController methods via injected code

**Discord DevTools (F12 from Discord tab)**:
- Run `document.querySelector()` and direct DOM queries
- Test selectors and inspect elements
- DiscordController is already available

### Executing JavaScript in Discord Webviews
```javascript
// Find Discord webview
const discordWebview = Array.from(document.querySelectorAll('webview')).find(wv => 
    wv.getAttribute('src') && wv.getAttribute('src').includes('discord.com/channels')
);

// Execute script and get results
discordWebview.executeScript({ code: 'document.title' }, (results) => {
    console.log('Discord tab title:', results[0]);
});

// IMPORTANT: executeScript uses callbacks, not promises
// results[0] contains the actual return value
// Do NOT use .then() - use callback function instead
```

---

## State Detection Logic

### User Status Detection
```javascript
function getUserStatus() {
    const statusRect = document.querySelector('rect[mask*="status-"]');
    if (!statusRect) return 'offline';
    
    const mask = statusRect.getAttribute('mask');
    if (mask.includes('status-dnd')) return 'dnd';
    else if (mask.includes('status-online')) return 'online';
    else if (mask.includes('status-idle')) return 'idle';
    else if (mask.includes('status-offline')) return 'offline';
    
    return 'offline';
}
```

### Voice Connection Detection
```javascript
function getVoiceState() {
    const channelEl = document.querySelector('.channel_e131a9 .lineClamp1__4bd52');
    const isConnected = !!channelEl;
    
    return {
        isConnected,
        voiceChannel: isConnected ? channelEl.textContent.trim() : null
    };
}
```

### Mute/Deafen State Detection
```javascript
function getAudioState() {
    const muteBtn = document.querySelector('button[aria-label="Mute"]');
    const deafenBtn = document.querySelector('button[aria-label="Deafen"]');
    
    return {
        isMuted: muteBtn ? muteBtn.getAttribute('aria-checked') === 'true' : false,
        isDeafened: deafenBtn ? deafenBtn.getAttribute('aria-checked') === 'true' : false
    };
}
```

---

## PROVEN WORKING Console Commands

### Discord DevTools Console Commands
Use these to test DOM access directly in Discord:

```javascript
// Test user status indicator
(function() {
    const statusRect = document.querySelector('rect[mask*="status-"]');
    if (statusRect) {
        const mask = statusRect.getAttribute('mask');
        const fill = statusRect.getAttribute('fill');
        console.log('Status rect found:', { mask, fill });
        return { mask, fill };
    }
    console.log('Status rect NOT found');
    return null;
})()

// Test voice channel name
(function() {
    const voiceChannel = document.querySelector('.channel_e131a9 .lineClamp1__4bd52');
    if (voiceChannel) {
        const text = voiceChannel.textContent;
        console.log('Voice channel found:', text);
        return text;
    }
    console.log('Voice channel NOT found');
    return null;
})()

// Test mute button state
(function() {
    const muteBtn = document.querySelector('button[aria-label="Mute"]');
    if (muteBtn) {
        const ariaChecked = muteBtn.getAttribute('aria-checked');
        console.log('Mute button found:', ariaChecked);
        return ariaChecked;
    }
    console.log('Mute button NOT found');
    return null;
})()

// Test deafen button state
(function() {
    const deafenBtn = document.querySelector('button[aria-label="Deafen"]');
    if (deafenBtn) {
        const ariaChecked = deafenBtn.getAttribute('aria-checked');
        console.log('Deafen button found:', ariaChecked);
        return ariaChecked;
    }
    console.log('Deafen button NOT found');
    return null;
})()
```

### Vivaldi UI DevTools Console Commands
Use these to trigger Discord actions from Vivaldi:

```javascript
// Toggle mute from Vivaldi console (✓ PROVEN WORKING)
(function() {
    const discordWebview = Array.from(document.querySelectorAll('webview')).find(wv => 
        wv.getAttribute('src') && wv.getAttribute('src').includes('discord.com')
    );
    
    if (discordWebview) {
        discordWebview.executeScript({
            code: `(function() {
                const muteBtn = document.querySelector('button[aria-label="Mute"]');
                if (muteBtn) {
                    muteBtn.click();
                    console.log('Mute toggled from Vivaldi!');
                    return true;
                }
                return false;
            })()`
        }, (results) => {
            console.log('Mute toggle result:', results[0]);
        });
    }
})()

// Toggle deafen from Vivaldi console (✓ PROVEN WORKING)
(function() {
    const discordWebview = Array.from(document.querySelectorAll('webview')).find(wv => 
        wv.getAttribute('src') && wv.getAttribute('src').includes('discord.com')
    );
    
    if (discordWebview) {
        discordWebview.executeScript({
            code: `(function() {
                const deafenBtn = document.querySelector('button[aria-label="Deafen"]');
                if (deafenBtn) {
                    deafenBtn.click();
                    console.log('Deafen toggled from Vivaldi!');
                    return true;
                }
                return false;
            })()`
        }, (results) => {
            console.log('Deafen toggle result:', results[0]);
        });
    }
})()

// Get Discord state from Vivaldi console
(function() {
    const discordWebview = Array.from(document.querySelectorAll('webview')).find(wv => 
        wv.getAttribute('src') && wv.getAttribute('src').includes('discord.com')
    );
    
    if (discordWebview) {
        discordWebview.executeScript({
            code: `(function() {
                const state = {
                    userStatus: 'offline',
                    voiceChannel: null,
                    isMuted: false,
                    isDeafened: false,
                    isConnected: false
                };
                
                // Get user status
                const statusRect = document.querySelector('rect[mask*="status-"]');
                if (statusRect) {
                    const mask = statusRect.getAttribute('mask');
                    if (mask.includes('status-dnd')) state.userStatus = 'dnd';
                    else if (mask.includes('status-online')) state.userStatus = 'online';
                    else if (mask.includes('status-idle')) state.userStatus = 'idle';
                    else if (mask.includes('status-offline')) state.userStatus = 'offline';
                }
                
                // Get voice channel
                const channelEl = document.querySelector('.channel_e131a9 .lineClamp1__4bd52');
                if (channelEl) {
                    state.voiceChannel = channelEl.textContent.trim();
                    state.isConnected = true;
                }
                
                // Get mute state
                const muteBtn = document.querySelector('button[aria-label="Mute"]');
                if (muteBtn) {
                    state.isMuted = muteBtn.getAttribute('aria-checked') === 'true';
                }
                
                // Get deafen state
                const deafenBtn = document.querySelector('button[aria-label="Deafen"]');
                if (deafenBtn) {
                    state.isDeafened = deafenBtn.getAttribute('aria-checked') === 'true';
                }
                
                return state;
            })()`
        }, (results) => {
            console.log('Discord state:', results[0]);
            // Example result: {isConnected: true, isDeafened: true, isMuted: true, userStatus: 'dnd', voiceChannel: 'General / Test Server'}
        });
    }
})()
```

---

## Implementation Notes

### Class Names (Hashed)
Discord uses hashed class names that may change with updates:
- `.channel_e131a9` - Voice channel container
- `.lineClamp1__4bd52` - Voice channel text
- `.rtcConnectionStatusLabel__06d62` - Connection status
- `.button__67645` - Base button class
- `.micButtonWithMenu__37e49` - Mute/deafen button wrapper

### aria-label Attributes (Stable)
The `aria-label` attributes are more stable than class names:
- `"Mute"` - Microphone mute button (✓ Discord + Vivaldi console tested)
- `"Deafen"` - Deafen button (✓ Discord + Vivaldi console tested)
- `"Disconnect"` - Disconnect from voice
- `"Noise Suppression powered by Krisp"` - Noise suppression toggle

### Status Detection (Robust)
Status detection via mask attribute is most reliable:
- `url(#svg-mask-status-dnd)` - Do Not Disturb
- `url(#svg-mask-status-online)` - Online
- `url(#svg-mask-status-idle)` - Idle
- `url(#svg-mask-status-offline)` - Offline

### Voice Channel Format
Voice channel text includes server name:
- `"General / Test Server"` - Channel "General" in server "Test Server"
- Returns `null` when not connected to voice