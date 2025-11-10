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
    `;
    document.head.appendChild(style);

    // Create widget HTML
    const wrapper = document.createElement('div');
    wrapper.className = 'discord-statusbar-wrapper';
    wrapper.id = 'discord-statusbar-main';
    wrapper.innerHTML = `
        <div class="discord-status-indicator"></div>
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
    `;

    // Get references
    const statusIndicator = wrapper.querySelector('.discord-status-indicator');
    const voiceInfo = wrapper.querySelector('.discord-voice-info');
    const muteBtn = wrapper.querySelector('#discord-mute-btn');
    const deafenBtn = wrapper.querySelector('#discord-deafen-btn');

    // Find Discord webview
    function findDiscordWebview() {
        const webviews = document.querySelectorAll('webview');
        console.log(`[Discord] Found ${webviews.length} total webviews`);
        
        for (const webview of webviews) {
            // Check both src attribute and src property
            const srcAttr = webview.getAttribute('src') || '';
            const srcProp = webview.src || '';
            
            // Try to get the actual URL from the webview
            let actualUrl = '';
            try {
                if (webview.executeScript) {
                    webview.executeScript({ code: 'window.location.href' }, (results) => {
                        if (results && results[0]) {
                            console.log(`[Discord] Webview actual URL: ${results[0]}`);
                        }
                    });
                }
            } catch (e) {}
            
            console.log(`[Discord] Checking webview - attribute: "${srcAttr}", property: "${srcProp}", partition: "${webview.partition}"`);
            
            // Make sure it's the actual discord.com page, not devtools or other chrome:// pages
            if (srcAttr.startsWith('https://discord.com') || srcProp.startsWith('https://discord.com')) {
                console.log(`[Discord] ✅ Found Discord webview: ${srcAttr || srcProp}`);
                return webview;
            }
        }
        console.log('[Discord] ❌ No Discord webview found');
        return null;
    }

    // Inject controller into Discord page
    function injectController() {
        console.log('[Discord] injectController() called');
        const webview = findDiscordWebview();
        if (!webview) {
            console.log('[Discord] No webview found, skipping injection');
            return;
        }

        // Listen for contentload event to ensure webview is ready (only add once)
        if (!contentLoadListenerAdded) {
            webview.addEventListener('contentload', function onContentLoad() {
                console.log('[Discord] Webview content loaded, injecting controller');
                tryInjectController(webview);
            });
            contentLoadListenerAdded = true;
        }

        // Also try immediately in case it's already loaded
        tryInjectController(webview);
    }

    function tryInjectController(webview) {
        console.log('[Discord] Checking if controller already injected...');
        // Check if already injected
        webview.executeScript({ code: 'typeof window.__discordController' }, (results) => {
            console.log('[Discord] Type check results:', results);
            if (results && results[0] === 'object') {
                // Already injected
                console.log('[Discord] Controller already injected, skipping');
                return;
            }

            console.log('[Discord] Controller not found, injecting now...');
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
                        
                        // Get user status from status indicator SVG rect
                        const statusRect = document.querySelector('rect[mask*="status-"]');
                        if (statusRect) {
                            const mask = statusRect.getAttribute('mask');
                            if (mask.includes('status-dnd')) state.userStatus = 'dnd';
                            else if (mask.includes('status-online')) state.userStatus = 'online';
                            else if (mask.includes('status-idle')) state.userStatus = 'idle';
                            else if (mask.includes('status-offline')) state.userStatus = 'offline';
                        }
                        
                        // Find voice channel by looking for channel name in voice panel
                        // Try multiple approaches to find voice channel name
                        const voiceChannelSelectors = [
                            '.lineClamp1__4bd52', // Direct class
                            '[data-text-variant*="text-xs"]', // Text variant attribute
                            'div[class*="lineClamp"]', // Partial class match
                        ];
                        
                        for (const selector of voiceChannelSelectors) {
                            const elements = document.querySelectorAll(selector);
                            for (const el of elements) {
                                const text = el.textContent.trim();
                                // Look for text that looks like a channel name (contains /)
                                if (text && text.includes('/') && text.length > 3) {
                                    // Make sure it's in a voice context (check parents for voice-related elements)
                                    const parent = el.closest('[class*="voice"], [class*="channel"], [class*="panel"]');
                                    if (parent || text.includes(' / ')) {
                                        state.voiceChannel = text;
                                        state.isConnected = true;
                                        break;
                                    }
                                }
                            }
                            if (state.voiceChannel) break;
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
                        
                        return JSON.stringify(state);
                    },
                    
                    toggleMute: function() {
                        const btn = document.querySelector('button[aria-label="Mute"]');
                        if (btn) btn.click();
                    },
                    
                    toggleDeafen: function() {
                        const btn = document.querySelector('button[aria-label="Deafen"]');
                        if (btn) btn.click();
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
        console.log('[Discord] pollDiscordState() called');
        const webview = findDiscordWebview();
        if (!webview) {
            console.log('[Discord] No webview in poll, marking as disconnected');
            lastState.isConnected = false;
            updateWidget();
            return;
        }

        console.log('[Discord] Polling state from webview...');
        try {
            webview.executeScript({ code: `
                (function() {
                    console.log('[Discord In-Page] Poll script executing...');
                    if (window.__discordController) {
                        console.log('[Discord In-Page] Controller found, getting state');
                        return window.__discordController.getState();
                    }
                    console.log('[Discord In-Page] Controller NOT found');
                    return null;
                })();
            ` }, (results) => {
                console.log('[Discord] Poll results:', results);
                if (results && results[0]) {
                    try {
                        lastState = JSON.parse(results[0]);
                        console.log('[Discord] Parsed state:', lastState);
                        updateWidget();
                    } catch (e) {
                        console.error('[Discord] ❌ Failed to parse Discord state:', e);
                    }
                } else {
                    console.log('[Discord] No results from poll (controller not ready?)');
                }
            });
        } catch (e) {
            console.error('[Discord] ❌ Failed to poll Discord state:', e);
        }
    }

    // Send command to Discord
    function sendCommand(command) {
        console.log(`[Discord] sendCommand('${command}') called`);
        const webview = findDiscordWebview();
        if (!webview) {
            console.error('[Discord] ❌ No webview found, cannot send command');
            return;
        }

        const script = `
            (function() {
                console.log('[Discord In-Page] Command: ${command}');
                if (window.__discordController) {
                    console.log('[Discord In-Page] Executing command');
                    window.__discordController.${command}();
                    return { success: true };
                } else {
                    console.error('[Discord In-Page] Controller not found!');
                    return { success: false, error: 'Controller not found' };
                }
            })();
        `;

        try {
            webview.executeScript({ code: script }, (result) => {
                console.log(`[Discord] Command '${command}' result:`, result);
            });
        } catch (e) {
            console.error('[Discord] ❌ Failed to send Discord command:', e);
        }
    }

    // Update widget UI
    function updateWidget() {
        const state = lastState;
        console.log('[Discord] updateWidget() called with state:', state);
        
        // Update status indicator
        statusIndicator.className = 'discord-status-indicator';
        if (state.userStatus === 'online') {
            statusIndicator.style.background = '#3BA55D';
        } else if (state.userStatus === 'idle') {
            statusIndicator.style.background = '#FAA81A';
        } else if (state.userStatus === 'dnd') {
            statusIndicator.style.background = '#ED4245';
        } else {
            statusIndicator.style.background = '#747F8D';
        }
        console.log('[Discord] Set status color for:', state.userStatus);
        
        // Update voice channel info
        if (state.isConnected && state.voiceChannel) {
            voiceInfo.textContent = '🔊 ' + state.voiceChannel;
            voiceInfo.style.display = 'block';
            console.log('[Discord] Showing voice channel:', state.voiceChannel);
        } else {
            voiceInfo.style.display = 'none';
            console.log('[Discord] No voice channel to display');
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
        console.log('[Discord] Mute state:', state.isMuted);
        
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
        console.log('[Discord] Deafen state:', state.isDeafened);
    }

    // Event handlers
    muteBtn.addEventListener('click', function() {
        sendCommand('toggleMute');
        // Optimistic update
        lastState.isMuted = !lastState.isMuted;
        updateWidget();
    });

    deafenBtn.addEventListener('click', function() {
        sendCommand('toggleDeafen');
        // Optimistic update
        lastState.isDeafened = !lastState.isDeafened;
        updateWidget();
    });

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
            // Insert after Settings button (left-aligned like System folder)
            const settingsButton = statusBar.querySelector('[name="Settings"]');
            if (settingsButton && settingsButton.nextSibling) {
                statusBar.insertBefore(wrapper, settingsButton.nextSibling);
            } else {
                // Fallback: insert at beginning of statusbar
                statusBar.insertBefore(wrapper, statusBar.firstChild);
            }
            console.log('Discord widget inserted after Settings');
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
