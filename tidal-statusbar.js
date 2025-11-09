setTimeout(function() {
console.log('Tidal Status Bar widget starting...');

(function() {
    // Configuration
    const CONFIG = {
        updateInterval: 1000, // Update every 1 second
        maxTitleLength: 40,
        minSpinnerDuration: 800, // Minimum time to show spinner (ms)
    };

    // State
    let lastCommandTime = 0;
    let isCommandPending = false;

    // Create styles
    const style = document.createElement('style');
    style.id = 'tidal-statusbar-style';
    style.textContent = `
        .tidal-statusbar-wrapper {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 0 12px;
            height: 100%;
            font-size: 11px;
            user-select: none;
            border-left: 1px solid var(--colorBorder);
            min-width: 200px;
            max-width: 400px;
        }

        .tidal-statusbar-controls {
            display: flex;
            gap: 4px;
        }

        .tidal-statusbar-btn {
            background: transparent;
            border: none;
            color: var(--colorFg);
            cursor: pointer;
            padding: 2px 4px;
            font-size: 12px;
            opacity: 0.8;
            transition: opacity 0.2s;
        }

        .tidal-statusbar-btn:hover {
            opacity: 1;
        }

        .tidal-statusbar-btn:active {
            opacity: 0.6;
        }

        .tidal-statusbar-info {
            flex: 1;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
        }

        .tidal-statusbar-track {
            font-weight: 600;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .tidal-statusbar-artist {
            opacity: 0.7;
            font-size: 10px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .tidal-statusbar-time {
            font-family: monospace;
            font-size: 10px;
            opacity: 0.6;
            white-space: nowrap;
        }

        .tidal-statusbar-artwork {
            width: 32px;
            height: 32px;
            border-radius: 4px;
            object-fit: cover;
            background: var(--colorBgDark);
            border: 1px solid var(--colorBorder);
            cursor: pointer;
            transition: transform 0.2s ease;
        }

        .tidal-statusbar-artwork:hover {
            transform: scale(1.15);
        }

        .tidal-statusbar-artwork:active {
            transform: scale(1.05);
        }

        .tidal-statusbar-spinner {
            display: inline-block;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            border: 2px solid var(--colorBorder);
            border-top-color: var(--colorFg);
            animation: tidal-spin 0.8s linear infinite;
            vertical-align: middle;
        }

        @keyframes tidal-spin {
            to { transform: rotate(360deg); }
        }

        .tidal-statusbar-artwork.loading {
            opacity: 0.5;
        }
    `;
    document.head.appendChild(style);

    // Create widget element
    function createWidget() {
        const wrapper = document.createElement('div');
        wrapper.className = 'tidal-statusbar-wrapper';
        wrapper.id = 'tidal-statusbar-main';

        wrapper.innerHTML = `
            <img class="tidal-statusbar-artwork" id="tidal-artwork" src="" alt="Album artwork">
            <div class="tidal-statusbar-controls">
                <button class="tidal-statusbar-btn" id="tidal-prev" title="Previous">⏮</button>
                <button class="tidal-statusbar-btn" id="tidal-play-pause" title="Play/Pause">
                    <span class="tidal-play-icon">⏸</span>
                    <div class="tidal-statusbar-spinner" style="display: none;"></div>
                </button>
                <button class="tidal-statusbar-btn" id="tidal-next" title="Next">⏭</button>
            </div>
            <div class="tidal-statusbar-info">
                <div class="tidal-statusbar-track">Initializing...</div>
                <div class="tidal-statusbar-artist"></div>
            </div>
            <div class="tidal-statusbar-time">0:00 / 0:00</div>
        `;

        // Add click handlers
        wrapper.querySelector('#tidal-prev').addEventListener('click', () => {
            showLoadingSpinner(wrapper);
            sendCommand('previous');
        });
        wrapper.querySelector('#tidal-play-pause').addEventListener('click', () => {
            showLoadingSpinner(wrapper);
            sendCommand('togglePlayPause');
        });
        wrapper.querySelector('#tidal-next').addEventListener('click', () => {
            showLoadingSpinner(wrapper);
            sendCommand('next');
        });
        
        // Click artwork to switch to Tidal tab
        wrapper.querySelector('#tidal-artwork').addEventListener('click', () => {
            const webview = findTidalWebview();
            if (!webview) {
                console.warn('No Tidal tab to switch to');
                return;
            }

            // Get the tab ID from the webview and activate it using Chrome tabs API
            const tabId = parseInt(webview.getAttribute('tab_id'));
            if (tabId) {
                chrome.tabs.update(tabId, {active: true}, () => {
                    console.log('✅ Switched to Tidal tab');
                });
            } else {
                console.warn('Could not find tab ID for Tidal webview');
            }
        });

        return wrapper;
    }

    // Format time as MM:SS
    function formatTime(seconds) {
        if (!seconds || isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // Show loading spinner immediately when button clicked
    function showLoadingSpinner(widget) {
        const playPauseBtn = widget.querySelector('#tidal-play-pause');
        const playIcon = playPauseBtn?.querySelector('.tidal-play-icon');
        const spinner = playPauseBtn?.querySelector('.tidal-statusbar-spinner');
        
        if (playIcon) playIcon.style.display = 'none';
        if (spinner) spinner.style.display = 'block';
        
        // Track that we sent a command
        lastCommandTime = Date.now();
        isCommandPending = true;
    }

    // Update widget UI
    function updateWidget(widget, state, isLoading = false) {
        const trackEl = widget.querySelector('.tidal-statusbar-track');
        const artistEl = widget.querySelector('.tidal-statusbar-artist');
        const timeEl = widget.querySelector('.tidal-statusbar-time');
        const playPauseBtn = widget.querySelector('#tidal-play-pause');
        const playIcon = playPauseBtn.querySelector('.tidal-play-icon');
        const spinner = playPauseBtn.querySelector('.tidal-statusbar-spinner');
        const artworkImg = widget.querySelector('#tidal-artwork');

        // Show/hide loading spinner
        if (isLoading) {
            if (playIcon) playIcon.style.display = 'none';
            if (spinner) spinner.style.display = 'block';
            trackEl.textContent = 'Loading controller...';
            return;
        }

        // Check if we should keep showing spinner (minimum duration not elapsed yet)
        const timeSinceCommand = Date.now() - lastCommandTime;
        if (isCommandPending && timeSinceCommand < CONFIG.minSpinnerDuration) {
            // Keep spinner visible for minimum duration
            if (playIcon) playIcon.style.display = 'none';
            if (spinner) spinner.style.display = 'block';
            
            // Schedule update after minimum duration
            setTimeout(() => {
                isCommandPending = false;
                updateWidget(widget, state, false);
            }, CONFIG.minSpinnerDuration - timeSinceCommand);
            
            // But still update the track info
        } else {
            // Command completed, hide spinner
            isCommandPending = false;
            if (playIcon) playIcon.style.display = 'inline';
            if (spinner) spinner.style.display = 'none';
        }

        // Truncate title if needed
        let title = state.trackTitle || 'Not playing';
        if (title.length > CONFIG.maxTitleLength) {
            title = title.substring(0, CONFIG.maxTitleLength - 3) + '...';
        }

        trackEl.textContent = title;
        artistEl.textContent = state.artist || '';
        timeEl.textContent = `${formatTime(state.currentTime)} / ${formatTime(state.duration)}`;
        
        // Update play/pause icon
        if (playIcon) {
            playIcon.textContent = state.isPlaying ? '⏸' : '▶';
        }
        
        // Update artwork
        if (state.artworkUrl && artworkImg) {
            artworkImg.src = state.artworkUrl;
            artworkImg.style.display = 'block';
        } else if (artworkImg) {
            artworkImg.style.display = 'none';
        }
    }

    // Find Tidal webview
    function findTidalWebview() {
        const webviews = document.querySelectorAll('webview');
        for (const webview of webviews) {
            const src = webview.src || '';
            // Make sure it's the actual tidal.com page, not devtools or other chrome:// pages
            if (src.startsWith('https://tidal.com') || src.startsWith('https://listen.tidal.com')) {
                return webview;
            }
        }
        return null;
    }

    // Send command to Tidal tab
    function sendCommand(command) {
        const webview = findTidalWebview();
        if (!webview) {
            console.warn('No Tidal tab found - open tidal.com in a tab');
            return;
        }

        const script = `
            if (window.TidalController) {
                window.TidalController.${command}();
            } else {
                console.warn('TidalController not found - paste tidal-controller.js into console');
            }
        `;

        try {
            webview.executeScript({ code: script }, (result) => {
                console.log('Sent command to Tidal:', command, result);
            });
        } catch (err) {
            console.error('Failed to send command:', err);
        }
    }

    // Poll for Tidal state
    function pollTidalState(widget) {
        const webview = findTidalWebview();
        if (!webview) {
            return; // No Tidal tab open
        }

        const script = `
            (function() {
                if (window.TidalController) {
                    return JSON.stringify(window.TidalController.getState());
                }
                return null;
            })();
        `;

        try {
            webview.executeScript({ code: script }, (results) => {
                if (results && results[0]) {
                    try {
                        const state = JSON.parse(results[0]);
                        if (state) {
                            updateWidget(widget, state, false);
                        }
                    } catch (err) {
                        // Invalid JSON, controller not ready - show loading
                        updateWidget(widget, {}, true);
                    }
                } else {
                    // No controller yet - show loading
                    updateWidget(widget, {}, true);
                }
            });
        } catch (err) {
            // Silently fail - controller might not be loaded yet
            updateWidget(widget, {}, true);
        }
    }

    // Inject controller into Tidal tabs
    function injectController() {
        const webview = findTidalWebview();
        if (!webview) return;

        // Check if already injected
        webview.executeScript({ code: 'typeof window.TidalController' }, (results) => {
            if (results && results[0] === 'object') {
                // Already injected
                return;
            }

            // Inject the controller code
            const controllerCode = `
if (!window.TidalController) {
  window.TidalController = {
    getState() {
      const video = document.querySelector('video');
      const trackTitle = document.querySelector('[data-test="footer-track-title"] a')?.textContent?.trim();
      const artist = document.querySelector('[data-test="grid-item-detail-text-title-artist"]')?.textContent?.trim();
      const album = document.querySelector('[data-test="playing-from-links"]')?.textContent?.trim();
      const currentTimeEl = document.querySelector('[data-test="current-time"]');
      const durationEl = document.querySelector('[data-test="duration"]');
      const artworkImg = document.querySelector('[data-test="current-media-imagery"] img');
      return {
        isPlaying: video && !video.paused,
        currentTime: video?.currentTime || 0,
        duration: video?.duration || 0,
        trackTitle: trackTitle || 'Unknown',
        artist: artist || 'Unknown',
        album: album || 'Unknown',
        currentTimeFormatted: currentTimeEl?.textContent || '0:00',
        durationFormatted: durationEl?.textContent || '0:00',
        artworkUrl: artworkImg?.src || '',
      };
    },
    play() { document.querySelector('[data-test="play"]')?.click(); },
    pause() { document.querySelector('[data-test="pause"]')?.click(); },
    togglePlayPause() {
      const video = document.querySelector('video');
      if (video && video.paused) { this.play(); } else { this.pause(); }
    },
    next() { document.querySelector('[data-test="next"]')?.click(); },
    previous() { document.querySelector('[data-test="previous"]')?.click(); },
    seek(s) { const v = document.querySelector('video'); if(v) v.currentTime = s; }
  };
  console.log('🎵 Tidal Controller auto-injected');
}
            `;

            webview.executeScript({ code: controllerCode }, () => {
                console.log('✅ Tidal controller injected successfully');
            });
        });
    }

    // Inject widget into status bar
    function injectWidget() {
        const existingWidget = document.getElementById('tidal-statusbar-main');
        
        const statusBar = document.querySelector('.toolbar.toolbar-statusbar');
        if (!statusBar) {
            console.warn('Status bar not found, retrying...');
            setTimeout(injectWidget, 1000);
            return;
        }

        // If widget exists but not in the status bar, remove it (happens on fullscreen toggle)
        if (existingWidget && !statusBar.contains(existingWidget)) {
            existingWidget.remove();
        }

        // Only create if it doesn't exist
        if (!document.getElementById('tidal-statusbar-main')) {
            const widget = createWidget();
            statusBar.appendChild(widget);
            console.log('Tidal status bar widget added');
        }
    }

    // Watch for status bar changes (fullscreen toggle, etc)
    const observer = new MutationObserver(() => {
        injectWidget();
    });

    // Observe the entire document for status bar appearing/disappearing
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // Initial injection
    injectWidget();

    // Start polling
    setInterval(() => {
        const widget = document.getElementById('tidal-statusbar-main');
        if (!widget) return;
        
        injectController(); // Keep trying to inject
        pollTidalState(widget);
    }, CONFIG.updateInterval);

    // Initial controller injection attempt
    setTimeout(() => injectController(), 500);

})();

}, 2000);
