setTimeout(function() {
console.log('Discord Status Bar widget starting...');

(function() {
    // Configuration
    const CONFIG = {
        updateInterval: 2000, // Poll every 2 seconds
    };

    // State
    let lastState = {
        userStatus: 'offline', // online, idle, dnd, offline
        voiceChannel: null,
        isMuted: false,
        isDeafened: false,
        isConnected: false
    };
    
    let contentLoadListenerAdded = false;
    let pausePolling = false; // Pause polling during optimistic updates

    // Create styles
    const style = document.createElement('style');
    style.id = 'discord-statusbar-style';
    style.textContent = `
        .discord-statusbar-wrapper {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 0 8px;
            height: 100%;
            font-size: 11px;
            user-select: none;
            border-right: 1px solid var(--colorBorder);
        }

        .discord-status-indicator {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #3BA55D;
            flex-shrink: 0;
        }

        .discord-voice-info {
            font-size: 10px;
            color: var(--colorFg);
            opacity: 0.7;
            cursor: pointer;
            transition: opacity 0.2s;
        }
        
        .discord-voice-info:hover {
            opacity: 1;
        }

        .discord-statusbar-btn {
            background: transparent;
            border: none;
            color: var(--colorFg);
            cursor: pointer;
            padding: 2px 4px;
            font-size: 14px;
            opacity: 0.7;
            transition: opacity 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .discord-statusbar-btn:hover {
            opacity: 1;
        }

        .discord-statusbar-btn.active {
            opacity: 1;
            color: #ED4245;
        }

        .discord-statusbar-btn svg {
            width: 16px;
            height: 16px;
            stroke: currentColor;
        }

        /* Quick switcher popup */
        .discord-switcher-popup {
            position: absolute;
            bottom: 100%;
            left: 0;
            background: var(--colorBg);
            border: 1px solid var(--colorBorder);
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            max-height: 400px;
            width: 320px;
            z-index: 1000;
            display: none;
            overflow: hidden;
            margin-bottom: 4px;
        }

        .discord-switcher-popup.open {
            display: block;
        }

        .discord-switcher-header {
            padding: 12px;
            border-bottom: 1px solid var(--colorBorder);
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
        }

        .discord-switcher-search {
            flex: 1;
            background: var(--colorBgDark);
            border: 1px solid var(--colorBorder);
            border-radius: 4px;
            padding: 6px 8px;
            color: var(--colorFg);
            font-size: 11px;
            outline: none;
        }

        .discord-switcher-search:focus {
            border-color: var(--colorHighlight);
        }

        .discord-switcher-close {
            background: none;
            border: none;
            color: var(--colorFg);
            cursor: pointer;
            font-size: 16px;
            opacity: 0.7;
            padding: 0;
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .discord-switcher-close:hover {
            opacity: 1;
        }

        .discord-switcher-list {
            max-height: 350px;
            overflow-y: auto;
        }

        .discord-switcher-item {
            display: flex;
            align-items: center;
            padding: 8px 12px;
            cursor: pointer;
            border-bottom: 1px solid var(--colorBorder);
            transition: background-color 0.2s;
        }

        .discord-switcher-item:hover {
            background: rgba(255,255,255,0.05);
        }

        .discord-switcher-item.current {
            background: rgba(78, 205, 196, 0.1);
        }

        .discord-switcher-item.selected {
            background: rgba(114, 137, 218, 0.2);
        }

        .discord-switcher-icon {
            width: 20px;
            height: 20px;
            margin-right: 8px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .discord-switcher-icon svg {
            width: 16px;
            height: 16px;
        }

        .discord-switcher-info {
            flex: 1;
            min-width: 0;
        }

        .discord-switcher-name {
            font-size: 11px;
            font-weight: 600;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .discord-switcher-server {
            font-size: 10px;
            opacity: 0.7;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .discord-switcher-badge {
            background: #ED4245;
            color: white;
            border-radius: 8px;
            padding: 2px 6px;
            font-size: 10px;
            font-weight: 600;
            margin-left: 8px;
        }

        /* Status switcher popup */
        .discord-status-popup {
            position: absolute;
            bottom: 100%;
            left: 0;
            background: var(--colorBg);
            border: 1px solid var(--colorBorder);
            border-radius: 4px;
            margin-bottom: 5px;
            min-width: 150px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            z-index: 10001;
            display: none;
        }

        .discord-status-popup.open {
            display: block;
        }

        .discord-status-option {
            padding: 6px 10px;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 11px;
        }

        .discord-status-option:hover {
            background: var(--colorHighlightBg);
        }

        .discord-status-option .status-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            flex-shrink: 0;
        }

        .discord-status-option .status-dot.online {
            background: #3BA55D;
        }

        .discord-status-option .status-dot.idle {
            background: #FAA81A;
        }

        .discord-status-option .status-dot.dnd {
            background: #ED4245;
        }

        .discord-status-option .status-dot.offline {
            background: #747F8D;
        }
    `;
    document.head.appendChild(style);

    // Create widget HTML
    const wrapper = document.createElement('div');
    wrapper.className = 'discord-statusbar-wrapper';
    wrapper.id = 'discord-statusbar-main';
    wrapper.innerHTML = `
        <div class="discord-status-indicator" style="cursor: pointer;"></div>
        <div class="discord-status-popup" id="discord-status-popup">
            <div class="discord-status-option" data-status="online">
                <span class="status-dot online"></span>Online
            </div>
            <div class="discord-status-option" data-status="idle">
                <span class="status-dot idle"></span>Idle
            </div>
            <div class="discord-status-option" data-status="dnd">
                <span class="status-dot dnd"></span>Do Not Disturb
            </div>
            <div class="discord-status-option" data-status="invisible">
                <span class="status-dot offline"></span>Invisible
            </div>
        </div>
        <span class="discord-voice-info">🔊 General</span>
        <button class="discord-statusbar-btn" id="discord-mute-btn" title="Mute">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="23" />
                <line x1="8" x2="16" y1="23" y2="23" />
            </svg>
        </button>
        <button class="discord-statusbar-btn" id="discord-deafen-btn" title="Deafen">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
            </svg>
        </button>
        <button class="discord-statusbar-btn" id="discord-disconnect-btn" title="Disconnect" style="display: none;">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91" />
                <line x1="23" x2="1" y1="1" y2="23" />
            </svg>
        </button>
        <button class="discord-statusbar-btn" id="discord-switcher-btn" title="Quick Switcher">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
        </button>
        <div class="discord-switcher-popup" id="discord-switcher-popup">
            <div class="discord-switcher-header">
                <input type="text" class="discord-switcher-search" id="discord-switcher-search" placeholder="Where would you like to go?">
                <button class="discord-switcher-close" id="discord-switcher-close">×</button>
            </div>
            <div class="discord-switcher-list" id="discord-switcher-list">
                <!-- Items will be populated here -->
            </div>
        </div>
    `;

    // Get references
    const statusIndicator = wrapper.querySelector('.discord-status-indicator');
    const statusPopup = wrapper.querySelector('#discord-status-popup');
    const voiceInfo = wrapper.querySelector('.discord-voice-info');
    const muteBtn = wrapper.querySelector('#discord-mute-btn');
    const deafenBtn = wrapper.querySelector('#discord-deafen-btn');
    const disconnectBtn = wrapper.querySelector('#discord-disconnect-btn');
    const switcherBtn = wrapper.querySelector('#discord-switcher-btn');
    const switcherPopup = wrapper.querySelector('#discord-switcher-popup');
    const switcherSearch = wrapper.querySelector('#discord-switcher-search');
    const switcherClose = wrapper.querySelector('#discord-switcher-close');
    const switcherList = wrapper.querySelector('#discord-switcher-list');

    // Find Discord webview
    function findDiscordWebview() {
        const webviews = document.querySelectorAll('webview');
        
        for (const webview of webviews) {
            const srcAttr = webview.getAttribute('src') || '';
            const srcProp = webview.src || '';
            
            // Make sure it's the actual discord.com page, not devtools or other chrome:// pages
            if (srcAttr.startsWith('https://discord.com') || srcProp.startsWith('https://discord.com')) {
                return webview;
            }
        }
        return null;
    }

    // Inject controller into Discord page
    function injectController() {
        const webview = findDiscordWebview();
        if (!webview) return;

        // Listen for contentload event to ensure webview is ready (only add once)
        if (!contentLoadListenerAdded) {
            webview.addEventListener('contentload', function onContentLoad() {
                tryInjectController(webview);
            });
            contentLoadListenerAdded = true;
        }

        // Also try immediately in case it's already loaded
        tryInjectController(webview);
    }

    function tryInjectController(webview) {
        // Check if already injected
        webview.executeScript({ code: 'typeof window.__discordController' }, (results) => {
            if (results && results[0] === 'object') {
                // Already injected
                return;
            }
            // Inject the controller code
            const controllerCode = `
                (function() {
                    if (window.__discordController) return;
                    
                    window.__discordController = {
                    getState: function() {
                        const state = {
                            userStatus: 'offline',
                            voiceChannel: null,
                            isMuted: false,
                            isDeafened: false,
                            isConnected: false
                        };
                        
                        // Get user status from the status text in profile section
                        // Look for text: "Online", "Idle", "Do Not Disturb", "Invisible"
                        const statusTextElement = document.querySelector('.animatedText_d79086');
                        if (statusTextElement) {
                            const statusText = statusTextElement.textContent.trim();
                            if (statusText === 'Online') state.userStatus = 'online';
                            else if (statusText === 'Idle') state.userStatus = 'idle';
                            else if (statusText === 'Do Not Disturb') state.userStatus = 'dnd';
                            else if (statusText === 'Invisible') state.userStatus = 'invisible';
                            else state.userStatus = 'offline';
                        } else {
                            // Fallback: try the SVG rect method
                            const statusRect = document.querySelector('rect[mask*="status-"]');
                            if (statusRect) {
                                const mask = statusRect.getAttribute('mask');
                                if (mask.includes('status-dnd')) state.userStatus = 'dnd';
                                else if (mask.includes('status-online')) state.userStatus = 'online';
                                else if (mask.includes('status-idle')) state.userStatus = 'idle';
                                else if (mask.includes('status-offline')) state.userStatus = 'offline';
                            }
                        }
                        
                        // Find voice channel by looking for channel name in voice panel
                        // Only when actually connected to voice (mute/deafen buttons exist)
                        const muteBtn = document.querySelector('button[aria-label="Mute"]');
                        const deafenBtn = document.querySelector('button[aria-label="Deafen"]');
                        
                        if (muteBtn && deafenBtn) {
                            // We're in a voice channel, find the channel name
                            const voiceChannelSelectors = [
                                '.lineClamp1__4bd52', // Direct class
                                '[data-text-variant*="text-xs"]', // Text variant attribute
                                'div[class*="lineClamp"]', // Partial class match
                            ];
                            
                            for (const selector of voiceChannelSelectors) {
                                const elements = document.querySelectorAll(selector);
                                for (const el of elements) {
                                    const text = el.textContent.trim();
                                    // Look for "Channel Name / Server Name" format (space before and after /)
                                    // Exclude URLs (no :// pattern)
                                    if (text && text.includes(' / ') && !text.includes('://') && text.length > 3) {
                                        state.voiceChannel = text;
                                        state.isConnected = true;
                                        break;
                                    }
                                }
                                if (state.voiceChannel) break;
                            }
                        }
                        
                        // Get mute and deafen state (already queried above)
                        if (muteBtn) {
                            state.isMuted = muteBtn.getAttribute('aria-checked') === 'true';
                        }
                        if (deafenBtn) {
                            state.isDeafened = deafenBtn.getAttribute('aria-checked') === 'true';
                        }
                        
                        return JSON.stringify(state);
                    },
                    
                    toggleMute: function() {
                        const btn = document.querySelector('button[aria-label="Mute"]');
                        if (btn) btn.click();
                    },
                    
                    toggleDeafen: function() {
                        const btn = document.querySelector('button[aria-label="Deafen"]');
                        if (btn) btn.click();
                    },
                    
                    disconnect: function() {
                        // Find and click the disconnect button
                        const disconnectBtn = document.querySelector('button[aria-label="Disconnect"]');
                        if (disconnectBtn) {
                            console.log('[Discord Controller] Clicking disconnect button');
                            disconnectBtn.click();
                            return true;
                        }
                        console.log('[Discord Controller] Disconnect button not found');
                        return false;
                    },
                    
                    navigateToChannel: function() {
                        // Find and click the voice channel name element
                        const selectors = [
                            '.lineClamp1__4bd52',
                            '[data-text-variant*="text-xs"]',
                            'div[class*="lineClamp"]'
                        ];
                        
                        for (const selector of selectors) {
                            const elements = document.querySelectorAll(selector);
                            for (const el of elements) {
                                const text = el.textContent.trim();
                                if (text && text.includes('/') && text.length > 3) {
                                    const parent = el.closest('[class*="voice"], [class*="channel"], [class*="panel"]');
                                    if (parent || text.includes(' / ')) {
                                        console.log('[Discord Controller] Clicking channel element:', text);
                                        el.click();
                                        return true;
                                    }
                                }
                            }
                        }
                        return false;
                    },
                    
                    openQuickSwitcher: function() {
                        // Try to find the "Find or start a conversation" button
                        let button = document.querySelector('button .overflow_b0dfc2')?.closest('button');
                        
                        if (!button) {
                            // Button not visible (probably in a call or server view)
                            // Click "Direct Messages" home button first to navigate to DMs view
                            console.log('[Discord Controller] Quick switcher button not visible, clicking DM home button');
                            const homeButton = document.querySelector('[data-list-item-id="guildsnav___home"]');
                            if (homeButton) {
                                homeButton.click();
                                // Wait a moment for navigation, then try to find button again
                                setTimeout(() => {
                                    button = document.querySelector('button .overflow_b0dfc2')?.closest('button');
                                    if (button) {
                                        console.log('[Discord Controller] Clicking quick switcher button after navigation');
                                        button.click();
                                    }
                                }, 100);
                                return true;
                            }
                            console.log('[Discord Controller] Could not find DM home button');
                            return false;
                        }
                        
                        console.log('[Discord Controller] Clicking quick switcher button');
                        button.click();
                        return true;
                    },
                    
                    getQuickSwitcherResults: function() {
                        // Extract results from Discord's quick switcher
                        const results = [];
                        const quickSwitcher = document.querySelector('.quickswitcher_ac6cb0');
                        if (!quickSwitcher) return JSON.stringify([]);
                        
                        const items = quickSwitcher.querySelectorAll('.result__71961');
                        items.forEach((item, index) => {
                            const ariaLabel = item.getAttribute('aria-label') || '';
                            const nameEl = item.querySelector('.name__71961 .match__71961');
                            const serverEl = item.querySelector('.misc__71961 .miscContainer_ac6cb0');
                            const badgeEl = item.querySelector('.badge__71961');
                            const iconEl = item.querySelector('.icon__71961');
                            
                            // Determine channel type from icon
                            let type = 'unknown';
                            if (iconEl) {
                                const iconPath = iconEl.querySelector('path');
                                if (iconPath) {
                                    const d = iconPath.getAttribute('d');
                                    if (d && d.includes('M12 3a1 1 0 0 0-1-1')) type = 'voice';
                                    else if (d && d.includes('M10.99 3.16')) type = 'text';
                                }
                            }
                            
                            results.push({
                                index,
                                name: nameEl ? nameEl.textContent.trim() : '',
                                server: serverEl ? serverEl.textContent.trim() : '',
                                badge: badgeEl ? badgeEl.textContent.trim() : '',
                                type,
                                ariaLabel,
                                isCurrent: item.getAttribute('aria-selected') === 'true'
                            });
                        });
                        
                        return JSON.stringify(results);
                    },
                    
                    selectQuickSwitcherItem: function(index) {
                        // Select item by index and press Enter
                        const items = document.querySelectorAll('.result__71961');
                        if (items[index]) {
                            items[index].click();
                            // Press Enter to confirm
                            setTimeout(() => {
                                document.dispatchEvent(new KeyboardEvent('keydown', {
                                    key: 'Enter',
                                    code: 'Enter',
                                    bubbles: true
                                }));
                            }, 50);
                            return true;
                        }
                        return false;
                    },
                    
                    closeQuickSwitcher: function() {
                        // Press Escape to close
                        document.dispatchEvent(new KeyboardEvent('keydown', {
                            key: 'Escape',
                            code: 'Escape',
                            bubbles: true
                        }));
                    },
                    
                    openStatusMenu: function() {
                        // Click avatar button to open profile menu
                        const avatar = document.querySelector('[aria-label="Set Status"]');
                        if (!avatar) {
                            console.log('[Discord Controller] Avatar button not found');
                            return false;
                        }
                        console.log('[Discord Controller] Clicking avatar button');
                        avatar.click();
                        
                        setTimeout(() => {
                            // Find Your Status menu item - try multiple approaches
                            let statusMenuRow = null;
                            
                            // Find "Your Status:" in menuItemContent elements
                            const menuItems = document.querySelectorAll('.menuItemContent_ce8328');
                            
                            for (const item of menuItems) {
                                const text = item.textContent.trim();
                                if (text.includes('Your Status') || text.includes('Status')) {
                                    // Go up 2 levels: menuItemContent -> menuItemInner -> menuItem (LI)
                                    statusMenuRow = item.parentElement?.parentElement;
                                    break;
                                }
                            }
                            
                            if (!statusMenuRow) {
                                console.log('[Discord Controller] Status menu item not found, trying alternative selector');
                                // Try alternative: look for any element containing "Status"
                                const allText = document.querySelectorAll('[role="menuitem"]');
                                for (const item of allText) {
                                    if (item.textContent.includes('Status')) {
                                        statusMenuRow = item;
                                        console.log('[Discord Controller] Found via role=menuitem:', item.textContent);
                                        break;
                                    }
                                }
                            }
                            
                            if (!statusMenuRow) {
                                console.log('[Discord Controller] Status menu item still not found');
                                return false;
                            }
                            
                            // Trigger mouse events on the menu row to show submenu
                            // Need both mouseenter and mouseover on both LI and inner button
                            statusMenuRow.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, cancelable: true, view: window }));
                            statusMenuRow.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true, view: window }));
                            
                            const innerButton = statusMenuRow.querySelector('[role="button"]');
                            if (innerButton) {
                                innerButton.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, cancelable: true, view: window }));
                                innerButton.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true, view: window }));
                            }
                        }, 300);
                    },
                    
                    clickStatus: function(statusName) {
                        // The submenu should already be open, just click it
                        const submenu = document.querySelector('#set-status-submenu');
                        if (!submenu) {
                            console.log('[Discord Controller] Submenu not found when trying to click');
                            return false;
                        }
                        
                        const statusItem = Array.from(submenu.querySelectorAll('[role="menuitem"]'))
                            .find(el => el.textContent.includes(statusName));
                        if (statusItem) {
                            console.log('[Discord Controller] Clicking status:', statusName);
                            statusItem.click();
                            return true;
                        }
                        console.log('[Discord Controller] Status item not found:', statusName);
                        return false;
                    },
                    
                    closeStatusMenu: function() {
                        // Click the avatar button again to close the menu
                        const avatar = document.querySelector('[aria-label="Set Status"]');
                        if (avatar) {
                            console.log('[Discord Controller] Clicking avatar to close menu');
                            avatar.click();
                            return true;
                        }
                        
                        console.log('[Discord Controller] Avatar button not found');
                        return false;
                    }
                };
                
                console.log('🎮 Discord controller injected successfully');
            })();
            `;

            try {
                webview.executeScript({ code: controllerCode }, (injectionResults) => {
                    console.log('[Discord] ✅ Controller injection executeScript completed');
                    console.log('[Discord] Injection results:', injectionResults);
                    
                    // Verify injection worked
                    setTimeout(() => {
                        webview.executeScript({ code: 'typeof window.__discordController' }, (verifyResults) => {
                            console.log('[Discord] Verification check - controller type:', verifyResults);
                            if (verifyResults && verifyResults[0] === 'object') {
                                console.log('[Discord] ✅✅ Controller verified as injected!');
                            } else {
                                console.error('[Discord] ❌ Controller injection failed verification!');
                            }
                        });
                    }, 100);
                });
            } catch (e) {
                console.error('[Discord] ❌ Failed to inject Discord controller:', e);
            }
        });
    }

    // Get state from Discord webview
    function pollDiscordState() {
        // Skip polling if we're in the middle of an optimistic update
        if (pausePolling) {
            return;
        }
        
        const webview = findDiscordWebview();
        if (!webview) {
            lastState.isConnected = false;
            updateWidget();
            return;
        }

        try {
            webview.executeScript({ code: `
                (function() {
                    if (window.__discordController) {
                        return window.__discordController.getState();
                    }
                    return null;
                })();
            ` }, (results) => {
                if (results && results[0]) {
                    try {
                        lastState = JSON.parse(results[0]);
                        updateWidget();
                    } catch (e) {
                        console.error('[Discord] Failed to parse state:', e);
                    }
                }
            });
        } catch (e) {
            console.error('[Discord] Failed to poll state:', e);
        }
    }

    // Send command to Discord
    function sendCommand(command, arg) {
        const webview = findDiscordWebview();
        if (!webview) return;

        const script = arg !== undefined ? `
            (function() {
                if (window.__discordController) {
                    window.__discordController.${command}('${arg}');
                }
            })();
        ` : `
            (function() {
                if (window.__discordController) {
                    window.__discordController.${command}();
                }
            })();
        `;

        try {
            webview.executeScript({ code: script });
        } catch (e) {
            console.error('[Discord] Failed to send command:', e);
        }
    }

    // Update widget UI
    function updateWidget() {
        const state = lastState;
        
        // Update status indicator
        statusIndicator.className = 'discord-status-indicator';
        if (state.userStatus === 'online') {
            statusIndicator.style.background = '#3BA55D';
        } else if (state.userStatus === 'idle') {
            statusIndicator.style.background = '#FAA81A';
        } else if (state.userStatus === 'dnd') {
            statusIndicator.style.background = '#ED4245';
        } else if (state.userStatus === 'invisible') {
            statusIndicator.style.background = '#747F8D';
        } else {
            // offline or unknown
            statusIndicator.style.background = '#747F8D';
        }
        
        // Update voice channel info and disconnect button
        if (state.isConnected && state.voiceChannel) {
            voiceInfo.textContent = '🔊 ' + state.voiceChannel;
            voiceInfo.style.display = 'block';
            disconnectBtn.style.display = 'flex';
        } else {
            voiceInfo.style.display = 'none';
            disconnectBtn.style.display = 'none';
        }
        
        // Update mute button
        muteBtn.classList.toggle('active', state.isMuted);
        if (state.isMuted) {
            muteBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                    <line x1="1" x2="23" y1="1" y2="23" />
                    <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
                    <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
                    <line x1="12" x2="12" y1="19" y2="23" />
                    <line x1="8" x2="16" y1="23" y2="23" />
                </svg>
            `;
        } else {
            muteBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" x2="12" y1="19" y2="23" />
                    <line x1="8" x2="16" y1="23" y2="23" />
                </svg>
            `;
        }
        
        // Update deafen button
        deafenBtn.classList.toggle('active', state.isDeafened);
        if (state.isDeafened) {
            deafenBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                    <line x1="1" x2="23" y1="1" y2="23" />
                    <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                    <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                </svg>
            `;
        } else {
            deafenBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                    <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                    <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                </svg>
            `;
        }
    }

    // Event handlers
    // Status indicator click - open Discord menu AND show our popup
    statusIndicator.addEventListener('click', function(e) {
        e.stopPropagation();
        
        if (statusPopup.classList.contains('open')) {
            // Already open, don't toggle - let click-outside handler close it
            return;
        } else {
            // Open Discord's status menu first
            openStatusPopup();
        }
    });

    // Helper to open status popup
    function openStatusPopup() {
        console.log('[Discord] Opening status popup');
        const webview = findDiscordWebview();
        if (!webview) {
            console.warn('[Discord] No Discord webview found');
            return;
        }

        // Show our popup immediately
        statusPopup.classList.add('open');

        // Open Discord's status menu (avatar button + mouseenter on "Your Status:")
        webview.executeScript({
            code: 'window.__discordController && window.__discordController.openStatusMenu()'
        });
    }

    // Helper to close status popup
    function closeStatusPopup() {
        statusPopup.classList.remove('open');
        
        // Close Discord's menu too
        const webview = findDiscordWebview();
        if (webview) {
            webview.executeScript({
                code: 'window.__discordController && window.__discordController.closeStatusMenu()'
            });
        }
    }

    // Status option click handlers
    const statusOptions = wrapper.querySelectorAll('.discord-status-option');
    statusOptions.forEach(option => {
        option.addEventListener('click', function(e) {
            e.stopPropagation();
            const status = option.dataset.status;
            const statusNames = {
                'online': 'Online',
                'idle': 'Idle',
                'dnd': 'Do Not Disturb',
                'invisible': 'Invisible'
            };
            
            console.log('[Discord] Clicking status:', statusNames[status]);
            
            // Pause polling and do optimistic update
            pausePolling = true;
            lastState.userStatus = status;
            updateWidget();
            
            // Wait a moment to ensure Discord's submenu is fully ready
            // (openStatusMenu takes 300ms total for menu to appear)
            setTimeout(() => {
                // Click the status in Discord's already-open submenu
                sendCommand('clickStatus', statusNames[status]);
                
                // Wait for the click to complete, THEN close everything and resume polling
                setTimeout(() => {
                    closeStatusPopup(); // This will close both our popup AND Discord's menu
                    
                    // Resume polling after a bit more delay to let Discord update
                    setTimeout(() => {
                        pausePolling = false;
                    }, 1000);
                }, 300);
            }, 500);
        });
    });

    // Click outside to close status popup
    document.addEventListener('click', function(e) {
        if (statusPopup.classList.contains('open') &&
            !statusPopup.contains(e.target) &&
            !statusIndicator.contains(e.target)) {
            closeStatusPopup();
        }
    });

    muteBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        sendCommand('toggleMute');
        // Optimistic update
        lastState.isMuted = !lastState.isMuted;
        updateWidget();
    });

    deafenBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        sendCommand('toggleDeafen');
        // Optimistic update
        lastState.isDeafened = !lastState.isDeafened;
        updateWidget();
    });

    disconnectBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        sendCommand('disconnect');
    });
    
    // Voice channel click - navigate to channel in Discord and switch tabs
    voiceInfo.addEventListener('click', function(e) {
        e.stopPropagation();
        console.log('[Discord] Voice channel clicked');
        
        const webview = findDiscordWebview();
        if (!webview) {
            console.warn('[Discord] No Discord webview found');
            return;
        }
        
        // Navigate to channel in Discord
        webview.executeScript({
            code: 'window.__discordController && window.__discordController.navigateToChannel()'
        }, (results) => {
            console.log('[Discord] Navigate result:', results);
        });
        
        // Switch to Discord tab
        const tabId = parseInt(webview.getAttribute('tab_id'));
        if (tabId) {
            chrome.tabs.update(tabId, {active: true});
        }
    });

    // Quick switcher button - toggle popup
    switcherBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleSwitcherPopup();
    });

    // Close switcher popup
    switcherClose.addEventListener('click', function(e) {
        e.stopPropagation();
        closeSwitcherPopup();
    });

    // Search input - type into Discord's quick switcher
    switcherSearch.addEventListener('input', function(e) {
        const query = e.target.value;
        
        if (query.length === 0) {
            // Empty query - fetch all results
            fetchSwitcherResults();
            return;
        }
        
        // Type into Discord's quick switcher and fetch results
        const webview = findDiscordWebview();
        if (!webview) return;

        webview.executeScript({
            code: `
                (function() {
                    const input = document.querySelector('.quickswitcher_ac6cb0 input');
                    if (input) {
                        input.value = ${JSON.stringify(query)};
                        input.dispatchEvent(new Event('input', { bubbles: true }));
                        input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                        return true;
                    }
                    return false;
                })();
            `
        }, () => {
            // Wait for Discord to update results
            setTimeout(() => fetchSwitcherResults(), 200);
        });
    });

    // Keyboard navigation in search input
    switcherSearch.addEventListener('keydown', function(e) {
        const items = switcherList.querySelectorAll('.discord-switcher-item');
        const currentIndex = Array.from(items).findIndex(item => item.classList.contains('selected'));

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
            selectItem(items, nextIndex);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
            selectItem(items, prevIndex);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const selectedItem = items[currentIndex];
            if (selectedItem) {
                selectedItem.click();
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closeSwitcherPopup();
        }
    });

    // Helper to select an item
    function selectItem(items, index) {
        items.forEach(item => item.classList.remove('selected'));
        if (items[index]) {
            items[index].classList.add('selected');
            items[index].scrollIntoView({ block: 'nearest' });
        }
    }

    // Close popup when clicking outside
    document.addEventListener('click', function(e) {
        if (switcherPopup.classList.contains('open') &&
            !switcherPopup.contains(e.target) &&
            !switcherBtn.contains(e.target)) {
            closeSwitcherPopup();
        }
    });

    // Toggle switcher popup
    function toggleSwitcherPopup() {
        if (switcherPopup.classList.contains('open')) {
            closeSwitcherPopup();
        } else {
            openSwitcherPopup();
        }
    }

    // Open switcher popup
    function openSwitcherPopup() {
        console.log('[Discord Switcher] Opening quick switcher');
        const webview = findDiscordWebview();
        if (!webview) {
            console.warn('[Discord Switcher] No Discord webview found');
            return;
        }

        // Show popup immediately with loading state
        switcherPopup.classList.add('open');
        switcherList.innerHTML = '<div style="padding: 40px 20px; text-align: center; opacity: 0.7;">Loading channels...</div>';
        switcherSearch.value = '!'; // Pre-fill with ! to show voice channels
        switcherSearch.focus();

        // Open Discord's quick switcher (keep it open in background)
        console.log('[Discord Switcher] Opening Discord quick switcher...');
        webview.executeScript({
            code: 'window.__discordController && window.__discordController.openQuickSwitcher()'
        });

        // Wait for page navigation and switcher to populate, then set the ! prefix
        setTimeout(() => {
            // Set the ! prefix in Discord's input too
            webview.executeScript({
                code: `
                    (function() {
                        const input = document.querySelector('.quickswitcher_ac6cb0 input');
                        if (input) {
                            input.value = '!';
                            input.dispatchEvent(new Event('input', { bubbles: true }));
                            input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                            return true;
                        }
                        return false;
                    })();
                `
            }, () => {
                // Fetch results after setting prefix
                setTimeout(() => {
                    fetchSwitcherResults();
                    // Re-focus our search input after Discord navigation
                    switcherSearch.focus();
                }, 100);
            });
        }, 600);
    }

    // Fetch results from Discord's quick switcher
    function fetchSwitcherResults() {
        const webview = findDiscordWebview();
        if (!webview) return;

        console.log('[Discord Switcher] Fetching results...');
        webview.executeScript({
            code: 'window.__discordController && window.__discordController.getQuickSwitcherResults()'
        }, (results) => {
            console.log('[Discord Switcher] Results:', results);
            if (results && results[0]) {
                try {
                    const channels = JSON.parse(results[0]);
                    console.log('[Discord Switcher] Parsed channels:', channels.length);
                    displaySwitcherResults(channels);
                } catch (e) {
                    console.error('[Discord Switcher] Failed to parse results:', e);
                    switcherList.innerHTML = '<div style="padding: 20px; text-align: center; opacity: 0.7;">Failed to load channels</div>';
                }
            } else {
                switcherList.innerHTML = '<div style="padding: 20px; text-align: center; opacity: 0.7;">No channels found</div>';
            }
        });
    }

    // Close switcher popup
    function closeSwitcherPopup() {
        switcherPopup.classList.remove('open');
        switcherSearch.value = '';
        switcherList.innerHTML = '';
        
        // Close Discord's quick switcher too
        const webview = findDiscordWebview();
        if (webview) {
            webview.executeScript({
                code: 'window.__discordController && window.__discordController.closeQuickSwitcher()'
            });
        }
    }

    // Display switcher results
    function displaySwitcherResults(channels) {
        switcherList.innerHTML = '';

        if (!channels || channels.length === 0) {
            switcherList.innerHTML = '<div style="padding: 20px; text-align: center; opacity: 0.7;">No channels found</div>';
            return;
        }

        channels.forEach(channel => {
            const item = document.createElement('div');
            item.className = 'discord-switcher-item';
            if (channel.isCurrent) item.classList.add('current');

            // Icon
            const icon = document.createElement('div');
            icon.className = 'discord-switcher-icon';
            if (channel.type === 'voice') {
                icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3a1 1 0 0 0-1-1h-.06a1 1 0 0 0-.74.32L5.92 7H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h2.92l4.28 4.68a1 1 0 0 0 .74.32H11a1 1 0 0 0 1-1V3Z" />
                </svg>`;
            } else {
                icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path fill-rule="evenodd" d="M10.99 3.16A1 1 0 1 0 9 2.84L8.15 8H4a1 1 0 0 0 0 2h3.82l-.67 4H3a1 1 0 1 0 0 2h3.82l-.8 4.84a1 1 0 0 0 1.97.32L8.85 16h4.97l-.8 4.84a1 1 0 0 0 1.97.32l.86-5.16H20a1 1 0 1 0 0-2h-3.82l.67-4H21a1 1 0 1 0 0-2h-3.82l.8-4.84a1 1 0 1 0-1.97-.32L15.15 8h-4.97l.8-4.84ZM14.15 14l.67-4H9.85l-.67 4h4.97Z" clip-rule="evenodd" />
                </svg>`;
            }

            // Info
            const info = document.createElement('div');
            info.className = 'discord-switcher-info';
            
            const name = document.createElement('div');
            name.className = 'discord-switcher-name';
            name.textContent = channel.name;
            
            const server = document.createElement('div');
            server.className = 'discord-switcher-server';
            server.textContent = channel.server;

            info.appendChild(name);
            if (channel.server) info.appendChild(server);

            // Badge
            if (channel.badge) {
                const badge = document.createElement('div');
                badge.className = 'discord-switcher-badge';
                badge.textContent = channel.badge;
                item.appendChild(icon);
                item.appendChild(info);
                item.appendChild(badge);
            } else {
                item.appendChild(icon);
                item.appendChild(info);
            }

            // Click handler
            item.addEventListener('click', function(e) {
                e.stopPropagation();
                navigateToSwitcherItem(channel.index);
            });

            switcherList.appendChild(item);
        });

        // Select the first item by default
        const items = switcherList.querySelectorAll('.discord-switcher-item');
        if (items.length > 0) {
            items[0].classList.add('selected');
        }
    }

    // Navigate to selected switcher item
    function navigateToSwitcherItem(index) {
        console.log('[Discord] Navigating to switcher item:', index);
        const webview = findDiscordWebview();
        if (!webview) return;

        // Discord's quick switcher is already open with our search results
        // Just click the item directly without re-opening
        webview.executeScript({
            code: `
                (function() {
                    if (!window.__discordController) return false;
                    return window.__discordController.selectQuickSwitcherItem(${index});
                })();
            `
        });

        // Switch to Discord tab
        const tabId = parseInt(webview.getAttribute('tab_id'));
        if (tabId) {
            chrome.tabs.update(tabId, {active: true});
        }

        // Close both our popup and Discord's quick switcher after a brief delay
        setTimeout(() => {
            closeSwitcherPopup();
        }, 100);
    }

    // Insert widget into status bar
    function injectWidget() {
        const existingWidget = document.getElementById('discord-statusbar-main');
        
        const statusBar = document.querySelector('.toolbar.toolbar-statusbar');
        if (!statusBar) {
            console.warn('Status bar not found, retrying...');
            setTimeout(injectWidget, 1000);
            return;
        }

        // If widget exists but not in the status bar, remove it
        if (existingWidget && !statusBar.contains(existingWidget)) {
            existingWidget.remove();
        }

        // Only create if it doesn't exist
        if (!document.getElementById('discord-statusbar-main')) {
            // Find the status info element (status message bar) and insert before it
            const statusInfo = statusBar.querySelector('.StatusInfo');
            if (statusInfo) {
                statusBar.insertBefore(wrapper, statusInfo);
            } else {
                // Fallback: append to end if we can't find status message
                statusBar.appendChild(wrapper);
            }
            console.log('Discord widget inserted');
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    function init() {
        injectWidget();
        
        // Initial controller injection attempt
        setTimeout(injectController, 500);
        
        // Start polling and keep trying to inject controller
        setInterval(() => {
            injectController(); // Keep trying to inject
            pollDiscordState();
        }, CONFIG.updateInterval);
        
        // Initial poll
        pollDiscordState();
    }

})();

}, 2000);
