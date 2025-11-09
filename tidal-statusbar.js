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
            align-items: center;
        }

        .tidal-statusbar-btn {
            background: transparent;
            border: none;
            color: inherit;
            cursor: pointer;
            padding: 4px;
            font-size: 12px;
            opacity: 0.8;
            transition: opacity 0.2s;
            position: relative;
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .tidal-statusbar-btn:hover {
            opacity: 1;
        }

        .tidal-statusbar-btn:active {
            opacity: 0.6;
        }

        .tidal-statusbar-btn.favorite {
            color: #ff6b6b;
        }

        .tidal-statusbar-btn.favorite.active {
            color: #ff4444;
        }

         .tidal-statusbar-btn.volume {
             color: inherit;
         }


        .tidal-volume-control {
            display: flex;
            align-items: center;
            gap: 4px;
            position: relative;
        }

        .tidal-volume-slider {
            width: 0;
            opacity: 0;
            transition: width 0.2s ease, opacity 0.2s ease;
            height: 3px;
            background: var(--colorBorder);
            border-radius: 1.5px;
            cursor: pointer;
            position: relative;
        }

        .tidal-volume-control:hover .tidal-volume-slider {
            width: 50px;
            opacity: 1;
        }

        .tidal-volume-slider-fill {
            height: 100%;
            background: #4ecdc4;
            border-radius: 1.5px;
            transition: none;
            position: relative;
        }

        .tidal-volume-handle {
            position: absolute;
            width: 8px;
            height: 8px;
            background: var(--colorFg);
            border: 2px solid var(--colorBg);
            border-radius: 50%;
            top: 50%;
            right: -4px;
            transform: translateY(-50%);
            opacity: 0;
            transition: opacity 0.2s ease;
            pointer-events: none;
        }

        .tidal-volume-control:hover .tidal-volume-handle {
            opacity: 1;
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
                font-size: 11px;
                opacity: 0.7;
                margin-left: 12px;
                white-space: nowrap;
            }

            /* Queue button positioning */
            #tidal-queue {
                margin-left: 8px;
            }

        .tidal-statusbar-artwork {
            width: 26px;
            height: 26px;
            border-radius: 4px;
            object-fit: cover;
            background: var(--colorBgDark);
            border: 1px solid var(--colorBorder);
            cursor: pointer;
            transition: width 0.2s ease, height 0.2s ease;
            display: none;
        }

        .tidal-statusbar-artwork:hover {
            width: 30px;
            height: 30px;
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

           /* Base active state: just remove dimming */
           .tidal-statusbar-btn.active {
              opacity: 1;
           }
 
           /* Shuffle/Repeat: small white Feather icons */
           .tidal-statusbar-controls .button-icon.favicon {
              width: 8px;
              height: 8px;
              display: block;
              margin: 0;
              filter: brightness(0) invert(1);
           }
 
           /* Highlight ON state for shuffle/repeat with neat square */
            #tidal-shuffle.active,
            #tidal-repeat.active {
               background-color: rgba(255, 255, 255, 0.14);
               border-radius: 2px;
            }

           /* Special highlight for repeat-one state */
            #tidal-repeat.repeat-one {
               background-color: rgba(255, 255, 255, 0.2);
               border-radius: 2px;
            }

           /* Add a "1" indicator for repeat-one state */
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

            /* Play queue popup */
             .tidal-queue-popup {
                position: absolute;
                bottom: 100%;
                right: 33px;
                background: var(--colorBg);
                border: 1px solid var(--colorBorder);
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                max-height: 400px;
                width: 320px;
                z-index: 1000;
                display: none;
                overflow: hidden;
             }

            .tidal-queue-popup.open {
               display: block;
            }

            .tidal-queue-header {
               padding: 12px;
               border-bottom: 1px solid var(--colorBorder);
               font-weight: 600;
               font-size: 12px;
               display: flex;
               justify-content: space-between;
               align-items: center;
            }

            .tidal-queue-close {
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

            .tidal-queue-close:hover {
               opacity: 1;
            }

            .tidal-queue-list {
               max-height: 300px;
               overflow-y: auto;
            }

            .tidal-queue-item {
               display: flex;
               align-items: center;
               padding: 8px 12px;
               cursor: pointer;
               border-bottom: 1px solid var(--colorBorder);
               transition: background-color 0.2s;
            }

            .tidal-queue-item:hover {
               background: rgba(255,255,255,0.05);
            }

            .tidal-queue-item.now-playing {
               background: rgba(255,255,255,0.1);
            }

            .tidal-queue-item-artwork {
               width: 32px;
               height: 32px;
               border-radius: 4px;
               object-fit: cover;
               margin-right: 8px;
               background: var(--colorBgDark);
            }

            .tidal-queue-item-info {
               flex: 1;
               min-width: 0;
            }

            .tidal-queue-item-title {
               font-size: 11px;
               font-weight: 600;
               white-space: nowrap;
               overflow: hidden;
               text-overflow: ellipsis;
               margin-bottom: 2px;
            }

            .tidal-queue-item-artist {
               font-size: 10px;
               opacity: 0.7;
               white-space: nowrap;
               overflow: hidden;
               text-overflow: ellipsis;
            }

            .tidal-queue-item.now-playing .tidal-queue-item-title {
               color: var(--colorHighlight);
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
                 <button class="tidal-statusbar-btn" id="tidal-shuffle" title="Toggle Shuffle">
                     <img class="button-icon favicon" src="https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/shuffle.svg" width="10" height="10" aria-hidden="true">
                 </button>
                 <button class="tidal-statusbar-btn" id="tidal-prev" title="Previous">⏮</button>
                 <button class="tidal-statusbar-btn" id="tidal-play-pause" title="Play/Pause">
                     <span class="tidal-play-icon">⏸</span>
                     <div class="tidal-statusbar-spinner" style="display: none;"></div>
                 </button>
                 <button class="tidal-statusbar-btn" id="tidal-next" title="Next">⏭</button>
                  <button class="tidal-statusbar-btn" id="tidal-repeat" title="Toggle Repeat">
                        <img class="button-icon favicon" src="https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/repeat.svg" width="10" height="10" aria-hidden="true">
                    </button>
                   <button class="tidal-statusbar-btn favorite" id="tidal-favorite" title="Add to Collection" style="margin-top: 2px;">♡</button>
                <div class="tidal-volume-control">
                    <button class="tidal-statusbar-btn volume" id="tidal-mute" title="Mute/Unmute">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="margin-top: 2x;">
                            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
                        </svg>
                    </button>
                    <div class="tidal-volume-slider" id="tidal-volume-slider" title="Volume">
                        <div class="tidal-volume-slider-fill" id="tidal-volume-fill">
                            <div class="tidal-volume-handle" id="tidal-volume-handle"></div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="tidal-statusbar-info">
                <div class="tidal-statusbar-track">Initializing...</div>
                <div class="tidal-statusbar-artist"></div>
            </div>
            <div class="tidal-statusbar-time">0:00 / 0:00</div>
            <button class="tidal-statusbar-btn" id="tidal-queue" title="Play Queue" style="width: 22px; height: 22px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="21" x2="3" y1="6" y2="6"></line>
                    <line x1="21" x2="3" y1="10" y2="10"></line>
                    <line x1="21" x2="3" y1="14" y2="14"></line>
                    <line x1="21" x2="3" y1="18" y2="18"></line>
                </svg>
            </button>
            <div class="tidal-queue-popup" id="tidal-queue-popup">
                <div class="tidal-queue-header">
                    <span>Play Queue</span>
                    <button class="tidal-queue-close" id="tidal-queue-close">×</button>
                </div>
                <div class="tidal-queue-list" id="tidal-queue-list">
                    <!-- Queue items will be populated here -->
                </div>
            </div>
        `;

        // Add click handlers
        wrapper.querySelector('#tidal-shuffle').addEventListener('click', () => {
            sendCommand('toggleShuffle');
        });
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
        wrapper.querySelector('#tidal-repeat').addEventListener('click', () => {
            sendCommand('cycleRepeatMode');
        });
        wrapper.querySelector('#tidal-favorite').addEventListener('click', () => {
            showLoadingSpinner(wrapper);
            sendCommand('toggleFavorite');
        });
        wrapper.querySelector('#tidal-mute').addEventListener('click', () => {
            sendCommand('toggleMute');
        });
        
        // Play queue button handler
        wrapper.querySelector('#tidal-queue').addEventListener('click', (e) => {
            e.stopPropagation();
            toggleQueuePopup(wrapper);
        });
        
        // Close queue popup
        wrapper.querySelector('#tidal-queue-close').addEventListener('click', (e) => {
            e.stopPropagation();
            closeQueuePopup(wrapper);
        });
        
        // Close popup when clicking outside
        document.addEventListener('click', (e) => {
            const popup = wrapper.querySelector('#tidal-queue-popup');
            const button = wrapper.querySelector('#tidal-queue');
            if (!popup.contains(e.target) && !button.contains(e.target)) {
                closeQueuePopup(wrapper);
            }
        });
        
        // Volume slider interaction with drag support
        const volumeSlider = wrapper.querySelector('#tidal-volume-slider');
        const volumeFill = wrapper.querySelector('#tidal-volume-fill');
        const volumeHandle = wrapper.querySelector('#tidal-volume-handle');
        let isDragging = false;
        let dragTimeout = null;
        
        const updateVolume = (clientX) => {
            const rect = volumeSlider.getBoundingClientRect();
            const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            
            // Instant visual feedback
            volumeFill.style.width = `${percent * 100}%`;
            

            
            // Clear existing timeout
            if (dragTimeout) clearTimeout(dragTimeout);
            
            // Send command after delay or on release
            const sendVolumeUpdate = () => {
                sendCommand('setVolume', percent);
            };
            
            if (isDragging) {
                // Delay while dragging
                dragTimeout = setTimeout(sendVolumeUpdate, 50);
            } else {
                // Immediate on click
                sendVolumeUpdate();
            }
        };
        
        volumeSlider.addEventListener('mousedown', (e) => {
            isDragging = true;
            updateVolume(e.clientX);
            e.preventDefault();
        });
        
        document.addEventListener('mousemove', (e) => {
            if (isDragging) {
                updateVolume(e.clientX);
            }
        });
        
        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                // Send final update immediately on release
                if (dragTimeout) {
                    clearTimeout(dragTimeout);
                    dragTimeout = null;
                }
                const rect = volumeSlider.getBoundingClientRect();
                const percent = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
                sendCommand('setVolume', percent);
            }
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

    // Toggle queue popup
    function toggleQueuePopup(widget) {
        const popup = widget.querySelector('#tidal-queue-popup');
        const isOpen = popup.classList.contains('open');
        
        if (isOpen) {
            closeQueuePopup(widget);
        } else {
            openQueuePopup(widget);
        }
    }
    
    // Open queue popup and load data
    function openQueuePopup(widget) {
        const popup = widget.querySelector('#tidal-queue-popup');
        popup.classList.add('open');
        loadPlayQueueData(widget);
    }
    
    // Close queue popup
    function closeQueuePopup(widget) {
        const popup = widget.querySelector('#tidal-queue-popup');
        popup.classList.remove('open');
    }
    
    // Load play queue data
    function loadPlayQueueData(widget) {
        const webview = findTidalWebview();
        if (!webview) return;
        
        const script = `
            if (window.TidalController && window.TidalController.getPlayQueueData) {
                JSON.stringify(window.TidalController.getPlayQueueData());
            } else {
                '[]';
            }
        `;
        
        try {
            webview.executeScript({ code: script }, (results) => {
                if (results && results[0]) {
                    try {
                        const queueData = JSON.parse(results[0]);
                        updateQueueDisplay(widget, queueData);
                    } catch (err) {
                        console.error('Failed to parse queue data:', err);
                    }
                }
            });
        } catch (err) {
            console.error('Failed to load queue data:', err);
        }
    }
    
    // Update queue display
    function updateQueueDisplay(widget, queueData) {
        const list = widget.querySelector('#tidal-queue-list');
        
        if (!queueData || queueData.length === 0) {
            list.innerHTML = '<div style="padding: 20px; text-align: center; opacity: 0.7;">Queue is empty</div>';
            return;
        }
        
        list.innerHTML = queueData.map(item => `
            <div class="tidal-queue-item ${item.isNowPlaying ? 'now-playing' : ''}" data-index="${item.index}">
                <img class="tidal-queue-item-artwork" src="${item.artwork || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiBmaWxsPSIjMzMzIi8+Cjx0ZXh0IHg9IjE2IiB5PSIyMCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEwIiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj4/PC90ZXh0Pgo8L3N2Zz4K'}" alt="">
                <div class="tidal-queue-item-info">
                    <div class="tidal-queue-item-title">${item.title}</div>
                    <div class="tidal-queue-item-artist">${item.artist}</div>
                </div>
            </div>
        `).join('');
        
        // Add click handlers to queue items
        list.querySelectorAll('.tidal-queue-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.dataset.index);
                
                // Update UI immediately - remove now-playing from all items, add to clicked one
                const allItems = list.querySelectorAll('.tidal-queue-item');
                allItems.forEach(i => i.classList.remove('now-playing'));
                item.classList.add('now-playing');
                
                // Then jump to the track
                jumpToTrackInQueue(index);
            });
        });
    }

    // Jump to specific track in queue
    function jumpToTrackInQueue(index) {
        const webview = findTidalWebview();
        if (!webview) return;

        console.log('Tidal Queue: Attempting to jump to track index:', index);

        webview.executeScript({ code: `
            (function() {
                try {
                    const targetIndex = ${index};
                    console.log('Jumping to track index:', targetIndex);
                    
                    // Use the exact same approach as getPlayQueueData - find playqueue items
                    const queueItems = document.querySelectorAll('[data-test="playqueue-item"]');
                    console.log('Found playqueue items:', queueItems.length);
                    
                    if (queueItems.length > targetIndex && queueItems[targetIndex]) {
                        console.log('Clicking playqueue item at index:', targetIndex);
                        
                        const targetItem = queueItems[targetIndex];
                        
                        // Try clicking the item itself first
                        if (typeof targetItem.click === 'function') {
                            targetItem.click();
                            return { success: true, message: 'Jumped to track ' + targetIndex };
                        }
                        
                        // If that doesn't work, try clicking the title or play button within it
                        const titleEl = targetItem.querySelector('[data-test="playqueue-item-title"]');
                        if (titleEl && typeof titleEl.click === 'function') {
                            titleEl.click();
                            return { success: true, message: 'Jumped to track via title ' + targetIndex };
                        }
                        
                        // Try finding a play button within the item
                        const playButton = targetItem.querySelector('button, [role="button"]');
                        if (playButton && typeof playButton.click === 'function') {
                            playButton.click();
                            return { success: true, message: 'Jumped to track via button ' + targetIndex };
                        }
                        
                        return { success: false, message: 'Found queue item but no clickable element at index ' + targetIndex };
                    }
                    
                    return { success: false, message: 'Could not find playqueue item at index ' + targetIndex + '. Found ' + queueItems.length + ' items.' };
                } catch (error) {
                    console.error('Error in jumpToTrackInQueue:', error);
                    return { success: false, message: error.message };
                }
            })()
        `}, (results) => {
            console.log('Tidal Queue: executeScript callback results:', results);
            
            if (results && results[0]) {
                const response = results[0];
                console.log('Tidal Queue: Response:', response);
                
                if (response.success) {
                    console.log('Tidal Queue: SUCCESS -', response.message);
                    // Update the queue display immediately to show selected track
                    const widget = document.querySelector('#tidal-statusbar-widget');
                    if (widget) {
                        // Remove now-playing class from all items
                        const allItems = widget.querySelectorAll('.tidal-queue-item');
                        allItems.forEach(item => item.classList.remove('now-playing'));
                        
                        // Add now-playing class to the clicked item
                        const clickedItem = widget.querySelector(`[data-index="${index}"]`);
                        if (clickedItem) {
                            clickedItem.classList.add('now-playing');
                        }
                    }
                } else {
                    console.warn('Tidal Queue: FAILED -', response.message);
                }
            } else {
                console.error('Tidal Queue: No results returned from executeScript');
            }
        });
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
        
// Update artwork - only show if we have a valid URL
        if (state.artworkUrl && artworkImg && state.artworkUrl.trim() !== '') {
            artworkImg.src = state.artworkUrl;
            artworkImg.style.display = 'block';
        } else if (artworkImg) {
            artworkImg.style.display = 'none';
        }
        
        // Update favorite button
        const favoriteBtn = widget.querySelector('#tidal-favorite');
        if (favoriteBtn) {
            favoriteBtn.textContent = state.isFavorite ? '♥' : '♡';
            favoriteBtn.classList.toggle('active', state.isFavorite);
        }
        
        // Update shuffle button
        const shuffleBtn = widget.querySelector('#tidal-shuffle');
        if (shuffleBtn) {
            shuffleBtn.classList.toggle('active', !!state.isShuffle);
        }

        // Update repeat button
        const repeatBtn = widget.querySelector('#tidal-repeat');
        if (repeatBtn) {
            // Remove all repeat state classes first
            repeatBtn.classList.remove('active', 'repeat-one');
            
            // Add appropriate class based on state
            if (state.repeatMode === 'one') {
                repeatBtn.classList.add('repeat-one');
            } else if (state.repeatMode === 'all') {
                repeatBtn.classList.add('active');
            }
            // 'off' state gets no special class
        }

        // Update volume controls
        const muteBtn = widget.querySelector('#tidal-mute');
        const volumeFill = widget.querySelector('#tidal-volume-fill');
        
        if (muteBtn) {
            // Update SVG icon for mute state
            const svg = muteBtn.querySelector('svg path');
            if (state.isMuted) {
                svg.setAttribute('d', 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z');
            } else {
                svg.setAttribute('d', 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z');
            }
            muteBtn.classList.toggle('active', state.isMuted);
        }
        
        if (volumeFill && typeof state.volumeLevel === 'number') {
            volumeFill.style.width = `${state.volumeLevel * 100}%`;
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
    function sendCommand(command, param = null) {
        const webview = findTidalWebview();
        if (!webview) {
            console.warn('No Tidal tab found - open tidal.com in a tab');
            return;
        }

        const script = `
            if (window.TidalController) {
                window.TidalController.${command}(${param !== null ? param : ''});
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
      const artistEl = document.querySelector('._currentMediaItemDetails_dc0f159 .artist-link') || document.querySelector('.artist-link');
      const artist = artistEl ? Array.from(artistEl.querySelectorAll('a[data-test="grid-item-detail-text-title-artist"]')).map(a => a.textContent.trim()).join(', ') : null;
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
         isFavorite: this.getFavoriteState(),
         volumeLevel: this.getVolumeLevel(),
         isMuted: this.getMuteState(),
         isShuffle: this.getShuffleState(),
         repeatMode: this.getRepeatMode(),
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
    seek(s) { const v = document.querySelector('video'); if(v) v.currentTime = s; },
     toggleFavorite() { 
      const btn = document.querySelector('[data-test="footer-favorite-button"]');
      if (btn) btn.click(); 
     },
    setVolume(level) {
      const video = document.querySelector('video');
      if (video) video.volume = Math.max(0, Math.min(1, level));
    },
     toggleMute() {
       const video = document.querySelector('video');
       if (video) video.muted = !video.muted;
     },
      toggleShuffle() {
       // Use the footer shuffle toggle, not the header "shuffle-all" actions
       const btn = document.querySelector('[data-test="shuffle"]');
       if (btn) btn.click();
      },
     cycleRepeatMode() {
       const btn = document.querySelector('[data-test="repeat"]');
       if (btn) btn.click();
     },
     getFavoriteState() {
       const btn = document.querySelector('[data-test="footer-favorite-button"]');
       return btn ? btn.getAttribute('aria-checked') === 'true' : false;
     },
     getVolumeLevel() {
       const video = document.querySelector('video');
       return video ? video.volume : 0;
     },
     getMuteState() {
       const video = document.querySelector('video');
       return video ? video.muted : false;
     },
     getShuffleState() {
       const btn = document.querySelector('[data-test="shuffle"]');
       return btn ? btn.getAttribute('aria-checked') === 'true' : false;
     },
       getRepeatMode() {
         const btn = document.querySelector('[data-test="repeat"]');
         if (!btn) return 'off';
         
         const ariaChecked = btn.getAttribute('aria-checked');
         const title = btn.title;
         
         // Check if repeat is off
         if (ariaChecked !== 'true') return 'off';
         
         // Check for repeat one vs repeat all
         if (title === 'Repeat one') return 'one';
         return 'all';
       },
       getPlayQueueData() {
         const items = document.querySelectorAll('[data-test="playqueue-item"]');
         return Array.from(items).map((item, index) => {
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
       }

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

