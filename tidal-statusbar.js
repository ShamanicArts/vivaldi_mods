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
    
    // Optimistic UI state (for instant feedback)
    let optimisticState = {
        isFavorite: null,
        isShuffle: null,
        repeatMode: null,
        isMuted: null,
        isPlaying: null
    };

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
            min-width: 300px;
            max-width: 600px;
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
            position: relative;
        }

        /* Vertical volume popup */
        .tidal-volume-popup {
            position: absolute;
            bottom: calc(100% + 4px);
            left: 50%;
            transform: translateX(-50%);
            background: var(--colorBg);
            border: 1px solid var(--colorBorder);
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            width: 40px;
            height: 120px;
            z-index: 1000;
            display: none;
            padding: 12px 0;
        }

        /* Tail/bridge to prevent gap - TIDAL's secret! */
        .tidal-volume-popup::after {
            content: "";
            position: absolute;
            bottom: -8px;
            left: 50%;
            transform: translateX(-50%) rotate(45deg);
            width: 16px;
            height: 16px;
            background: var(--colorBg);
            border-right: 1px solid var(--colorBorder);
            border-bottom: 1px solid var(--colorBorder);
            z-index: -1;
        }

        .tidal-volume-control:hover .tidal-volume-popup {
            display: block;
        }

        .tidal-volume-slider {
            width: 4px;
            height: 100%;
            background: var(--colorBorder);
            border-radius: 2px;
            cursor: pointer;
            position: relative;
            margin: 0 auto;
        }

        .tidal-volume-slider-fill {
            width: 100%;
            background: #4ecdc4;
            border-radius: 2px;
            transition: none;
            position: absolute;
            bottom: 0;
        }

        .tidal-volume-handle {
            position: absolute;
            width: 12px;
            height: 12px;
            background: var(--colorFg);
            border: 2px solid var(--colorBg);
            border-radius: 50%;
            left: 50%;
            bottom: calc(100% - 6px);
            transform: translateX(-50%);
            pointer-events: none;
        }



        .tidal-statusbar-info {
            flex: 1;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
            position: relative;
            cursor: pointer;
            transition: opacity 0.2s;
        }

        .tidal-statusbar-info:hover {
            opacity: 0.8;
        }

        .tidal-statusbar-track {
            font-weight: 600;
            white-space: nowrap;
            overflow: hidden;
            position: relative;
        }

        .tidal-statusbar-track-inner {
            display: inline-block;
            padding-right: 20px;
            animation: none;
        }

        .tidal-statusbar-track.overflowing .tidal-statusbar-track-inner {
            animation: scroll-text 12s linear 2s infinite;
        }

        .tidal-statusbar-artist {
            opacity: 0.7;
            font-size: 10px;
            white-space: nowrap;
            overflow: hidden;
            position: relative;
        }

        .tidal-statusbar-artist-inner {
            display: inline-block;
            padding-right: 20px;
            animation: none;
        }

        .tidal-statusbar-artist.overflowing .tidal-statusbar-artist-inner {
            animation: scroll-text 12s linear 2s infinite;
        }

        @keyframes scroll-text {
            0%, 15% {
                transform: translateX(0);
            }
            85%, 100% {
                transform: translateX(calc(-100% + var(--container-width)));
            }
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
                gap: 8px;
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

            .tidal-queue-item.selected {
               background: rgba(114, 137, 218, 0.2);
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

             /* Search input in queue popup header */
             .tidal-search-container {
                flex: 1;
                position: relative;
                display: flex;
                align-items: center;
             }

             .tidal-search-input {
                width: 100%;
                background: var(--colorBgDark);
                border: 1px solid var(--colorBorder);
                border-radius: 4px;
                padding: 4px 24px 4px 8px;
                color: var(--colorFg);
                font-size: 11px;
                outline: none;
             }

             .tidal-search-input:focus {
                border-color: var(--colorHighlight);
             }

             .tidal-search-clear {
                position: absolute;
                right: 4px;
                background: none;
                border: none;
                color: var(--colorFg);
                cursor: pointer;
                font-size: 14px;
                opacity: 0.7;
                padding: 2px 4px;
                display: none;
             }

             .tidal-search-clear.visible {
                display: block;
             }

             .tidal-search-clear:hover {
                opacity: 1;
             }

             /* Search results */
             .tidal-search-results {
                display: none;
                max-height: 300px;
                overflow-y: auto;
             }

             .tidal-search-results.active {
                display: block;
             }

             .tidal-search-section-header {
                padding: 8px 12px;
                font-size: 10px;
                font-weight: 600;
                opacity: 0.7;
                text-transform: uppercase;
                background: var(--colorBgDark);
             }

             .tidal-search-result-item {
                display: flex;
                align-items: center;
                padding: 8px 12px;
                cursor: pointer;
                border-bottom: 1px solid var(--colorBorder);
                transition: background-color 0.2s;
             }

             .tidal-search-result-item:hover {
                background: rgba(255,255,255,0.05);
             }

             .tidal-search-result-item.selected {
                background: rgba(114, 137, 218, 0.2);
             }

             .tidal-search-result-artwork {
                width: 32px;
                height: 32px;
                border-radius: 4px;
                object-fit: cover;
                margin-right: 8px;
                background: var(--colorBgDark);
             }

             .tidal-search-result-artwork.artist {
                border-radius: 50%;
             }

             .tidal-search-result-info {
                flex: 1;
                min-width: 0;
             }

             .tidal-search-result-title {
                font-size: 11px;
                font-weight: 600;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                margin-bottom: 2px;
             }

             .tidal-search-result-subtitle {
                font-size: 10px;
                opacity: 0.7;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
             }

             .tidal-search-expand {
                padding: 8px 12px;
                background: none;
                border: none;
                border-bottom: 1px solid var(--colorBorder);
                color: var(--colorFg);
                cursor: pointer;
                width: 100%;
                text-align: left;
                font-size: 10px;
                opacity: 0.7;
             }

             .tidal-search-expand:hover {
                opacity: 1;
                background: rgba(255,255,255,0.05);
             }

             .tidal-artists-collapsed .tidal-search-result-item:nth-child(n+3) {
                display: none;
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
            <div class="tidal-statusbar-info" id="tidal-track-info" title="Go to track page">
                <div class="tidal-statusbar-track">
                    <span class="tidal-statusbar-track-inner">Initializing...</span>
                </div>
                <div class="tidal-statusbar-artist">
                    <span class="tidal-statusbar-artist-inner"></span>
                </div>
            </div>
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
                    <div class="tidal-volume-popup" id="tidal-volume-popup">
                        <div class="tidal-volume-slider" id="tidal-volume-slider" title="Volume">
                            <div class="tidal-volume-slider-fill" id="tidal-volume-fill">
                                <div class="tidal-volume-handle" id="tidal-volume-handle"></div>
                            </div>
                        </div>
                    </div>
                </div>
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
                    <div class="tidal-search-container">
                        <input type="text" class="tidal-search-input" id="tidal-search-input" placeholder="Search...">
                        <button class="tidal-search-clear" id="tidal-search-clear">×</button>
                    </div>
                    <button class="tidal-queue-close" id="tidal-queue-close">×</button>
                </div>
                <div class="tidal-queue-list" id="tidal-queue-list">
                    <!-- Queue items will be populated here -->
                </div>
                <div class="tidal-search-results" id="tidal-search-results">
                    <!-- Search results will be populated here -->
                </div>
            </div>
        `;

        // Add click handlers with optimistic UI updates
        wrapper.querySelector('#tidal-shuffle').addEventListener('click', () => {
            // Optimistic: toggle immediately
            const shuffleBtn = wrapper.querySelector('#tidal-shuffle');
            const currentState = shuffleBtn.classList.contains('active');
            optimisticState.isShuffle = !currentState;
            shuffleBtn.classList.toggle('active', optimisticState.isShuffle);
            
            sendCommand('toggleShuffle');
        });
        
        wrapper.querySelector('#tidal-prev').addEventListener('click', () => {
            showLoadingSpinner(wrapper);
            sendCommand('previous');
        });
        
        wrapper.querySelector('#tidal-play-pause').addEventListener('click', () => {
            // Optimistic: toggle play state immediately
            const playIcon = wrapper.querySelector('.tidal-play-icon');
            const currentPlaying = playIcon?.textContent === '⏸';
            optimisticState.isPlaying = !currentPlaying;
            if (playIcon) {
                playIcon.textContent = optimisticState.isPlaying ? '⏸' : '▶';
            }
            
            showLoadingSpinner(wrapper);
            sendCommand('togglePlayPause');
        });
        
        wrapper.querySelector('#tidal-next').addEventListener('click', () => {
            showLoadingSpinner(wrapper);
            sendCommand('next');
        });
        
        wrapper.querySelector('#tidal-repeat').addEventListener('click', () => {
            // Optimistic: cycle repeat mode immediately
            const repeatBtn = wrapper.querySelector('#tidal-repeat');
            let currentMode = 'off';
            if (repeatBtn.classList.contains('repeat-one')) {
                currentMode = 'one';
            } else if (repeatBtn.classList.contains('active')) {
                currentMode = 'all';
            }
            
            // Cycle: off -> all -> one -> off
            const nextMode = currentMode === 'off' ? 'all' : (currentMode === 'all' ? 'one' : 'off');
            optimisticState.repeatMode = nextMode;
            
            repeatBtn.classList.remove('active', 'repeat-one');
            if (nextMode === 'one') {
                repeatBtn.classList.add('repeat-one');
            } else if (nextMode === 'all') {
                repeatBtn.classList.add('active');
            }
            
            sendCommand('cycleRepeatMode');
        });
        
        wrapper.querySelector('#tidal-favorite').addEventListener('click', () => {
            // Optimistic: toggle favorite immediately
            const favoriteBtn = wrapper.querySelector('#tidal-favorite');
            const currentFavorite = favoriteBtn.classList.contains('active');
            optimisticState.isFavorite = !currentFavorite;
            favoriteBtn.textContent = optimisticState.isFavorite ? '♥' : '♡';
            favoriteBtn.classList.toggle('active', optimisticState.isFavorite);
            
            sendCommand('toggleFavorite');
        });
        
        wrapper.querySelector('#tidal-mute').addEventListener('click', () => {
            // Optimistic: toggle mute immediately
            const muteBtn = wrapper.querySelector('#tidal-mute');
            const svg = muteBtn.querySelector('svg path');
            const currentMuted = muteBtn.classList.contains('active');
            optimisticState.isMuted = !currentMuted;
            
            if (optimisticState.isMuted) {
                svg.setAttribute('d', 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z');
            } else {
                svg.setAttribute('d', 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z');
            }
            muteBtn.classList.toggle('active', optimisticState.isMuted);
            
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
        
        // Search input handler
        const searchInput = wrapper.querySelector('#tidal-search-input');
        const searchClear = wrapper.querySelector('#tidal-search-clear');
        
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            
            // Show/hide clear button
            if (query.length > 0) {
                searchClear.classList.add('visible');
            } else {
                searchClear.classList.remove('visible');
                // Show queue when search is cleared
                showQueueView(wrapper);
                return;
            }
            
            // Trigger search on TIDAL
            if (query.length >= 2) {
                performSearch(wrapper, query);
            }
        });
        
        // Clear search button
        searchClear.addEventListener('click', () => {
            searchInput.value = '';
            searchClear.classList.remove('visible');
            showQueueView(wrapper);
        });

        // Keyboard navigation in search input
        searchInput.addEventListener('keydown', (e) => {
            const queueList = wrapper.querySelector('#tidal-queue-list');
            const searchResults = wrapper.querySelector('#tidal-search-results');
            const activeList = searchResults.classList.contains('active') ? searchResults : queueList;
            const items = activeList.querySelectorAll('.tidal-queue-item, .tidal-search-result-item');
            const currentIndex = Array.from(items).findIndex(item => item.classList.contains('selected'));

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
                selectTidalItem(items, nextIndex);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
                selectTidalItem(items, prevIndex);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const selectedItem = items[currentIndex];
                if (selectedItem) {
                    selectedItem.click();
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                closeQueuePopup(wrapper);
            }
        });

        // Helper to select a TIDAL item
        function selectTidalItem(items, index) {
            items.forEach(item => item.classList.remove('selected'));
            if (items[index]) {
                items[index].classList.add('selected');
                items[index].scrollIntoView({ block: 'nearest' });
            }
        }
        
        // Volume slider interaction with drag support (VERTICAL)
        const volumeSlider = wrapper.querySelector('#tidal-volume-slider');
        const volumeFill = wrapper.querySelector('#tidal-volume-fill');
        const volumeHandle = wrapper.querySelector('#tidal-volume-handle');
        let isDragging = false;
        let dragTimeout = null;
        
        const updateVolume = (clientY) => {
            const rect = volumeSlider.getBoundingClientRect();
            // VERTICAL: Calculate from bottom (reversed Y-axis)
            // Bottom of slider = 100% volume, Top = 0% volume
            const percent = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
            
            // Instant visual feedback (height from bottom)
            volumeFill.style.height = `${percent * 100}%`;
            
            // Update handle position (it's inside fill, positioned at top of fill)
            // No additional update needed - handle moves with fill automatically
            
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
            updateVolume(e.clientY);
            e.preventDefault();
        });
        
        document.addEventListener('mousemove', (e) => {
            if (isDragging) {
                updateVolume(e.clientY);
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
                const percent = Math.max(0, Math.min(1, (rect.bottom - event.clientY) / rect.height));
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
        
        // Click track info to navigate to track page
        wrapper.querySelector('#tidal-track-info').addEventListener('click', () => {
            const webview = findTidalWebview();
            if (!webview) {
                console.warn('No Tidal tab to switch to');
                return;
            }

            // Navigate to the current track page
            webview.executeScript({
                code: `
                    (function() {
                        const trackLink = document.querySelector('[data-test="footer-track-title"] a');
                        if (trackLink) {
                            trackLink.click();
                            return { success: true };
                        }
                        return { success: false, message: 'Track link not found' };
                    })()
                `
            }, (results) => {
                if (results && results[0] && results[0].success) {
                    // Also switch to the TIDAL tab
                    const tabId = parseInt(webview.getAttribute('tab_id'));
                    if (tabId) {
                        chrome.tabs.update(tabId, {active: true});
                    }
                }
            });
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
        
        // Focus the search input
        const searchInput = widget.querySelector('#tidal-search-input');
        if (searchInput) {
            setTimeout(() => searchInput.focus(), 100);
        }
    }
    
    // Close queue popup
    function closeQueuePopup(widget) {
        const popup = widget.querySelector('#tidal-queue-popup');
        popup.classList.remove('open');
        // Clear search when closing
        const searchInput = widget.querySelector('#tidal-search-input');
        const searchClear = widget.querySelector('#tidal-search-clear');
        if (searchInput) searchInput.value = '';
        if (searchClear) searchClear.classList.remove('visible');
        showQueueView(widget);
    }
    
    // Show queue view (hide search results)
    function showQueueView(widget) {
        const queueList = widget.querySelector('#tidal-queue-list');
        const searchResults = widget.querySelector('#tidal-search-results');
        if (queueList) queueList.style.display = 'block';
        if (searchResults) searchResults.classList.remove('active');
    }
    
    // Show search results view (hide queue)
    function showSearchView(widget) {
        const queueList = widget.querySelector('#tidal-queue-list');
        const searchResults = widget.querySelector('#tidal-search-results');
        if (queueList) queueList.style.display = 'none';
        if (searchResults) searchResults.classList.add('active');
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

        // Select first item by default
        const items = list.querySelectorAll('.tidal-queue-item');
        if (items.length > 0) {
            items[0].classList.add('selected');
        }
    }

    // Perform search on TIDAL
    function performSearch(widget, query) {
        const webview = findTidalWebview();
        if (!webview) return;
        
        console.log('Performing search for:', query);
        
        // Send search query to TIDAL
        webview.executeScript({
            code: `
                (function() {
                    const input = document.querySelector('[data-test="search-popover-search-field"]');
                    if (!input) return { success: false, message: 'Search input not found' };
                    
                    input.click();
                    input.focus();
                    input.value = '${query.replace(/'/g, "\\'")}';
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                    
                    return { success: true, message: 'Search triggered' };
                })()
            `
        }, (results) => {
            if (results && results[0] && results[0].success) {
                console.log('Search triggered, fetching results...');
                // Wait a moment for results to populate, then fetch them
                setTimeout(() => fetchSearchResults(widget), 500);
            } else {
                console.error('Failed to trigger search:', results);
            }
        });
    }
    
    // Fetch search results from TIDAL popover
    function fetchSearchResults(widget) {
        const webview = findTidalWebview();
        if (!webview) return;
        
        webview.executeScript({
            code: `
                (function() {
                    const popover = document.querySelector('[data-test="search-popover-popover"]');
                    if (!popover) return { success: false, artists: [], tracks: [] };
                    
                    const artistResults = Array.from(popover.querySelectorAll('[data-test^="artist-direct-hit-"]:not([data-test$="--play-button"]):not([data-test$="--context-menu-button"])')).map(el => ({
                        type: 'artist',
                        dataTest: el.getAttribute('data-test'),
                        name: el.querySelector('a')?.textContent,
                        url: el.querySelector('a')?.href,
                        artwork: el.querySelector('img')?.src
                    }));
                    
                    const trackResults = Array.from(popover.querySelectorAll('[data-test^="track-direct-hit-"]:not([data-test$="--play-button"]):not([data-test$="--context-menu-button"])')).map(el => ({
                        type: 'track',
                        dataTest: el.getAttribute('data-test'),
                        title: el.querySelector('a')?.textContent,
                        artist: Array.from(el.querySelectorAll('[data-test="grid-item-detail-text-title-artist"]')).map(a => a.textContent).join(', '),
                        url: el.querySelector('a')?.href,
                        artwork: el.querySelector('img')?.src
                    }));
                    
                    return { success: true, artists: artistResults, tracks: trackResults };
                })()
            `
        }, (results) => {
            if (results && results[0] && results[0].success) {
                console.log('Search results:', results[0]);
                displaySearchResults(widget, results[0].artists, results[0].tracks);
            } else {
                console.error('Failed to fetch search results');
            }
        });
    }

    // Display search results
    function displaySearchResults(widget, artists, tracks) {
        const resultsContainer = widget.querySelector('#tidal-search-results');
        resultsContainer.innerHTML = '';
        
        // Show search view
        showSearchView(widget);
        
        // Artists section
        if (artists && artists.length > 0) {
            const artistsSection = document.createElement('div');
            artistsSection.className = 'tidal-artists-section tidal-artists-collapsed';
            artistsSection.id = 'tidal-artists-section';
            
            const header = document.createElement('div');
            header.className = 'tidal-search-section-header';
            header.textContent = `Artists (${artists.length})`;
            artistsSection.appendChild(header);
            
            artists.forEach(artist => {
                const item = createSearchResultItem(artist);
                artistsSection.appendChild(item);
            });
            
            // Add expand button if more than 2 artists
            if (artists.length > 2) {
                const expandBtn = document.createElement('button');
                expandBtn.className = 'tidal-search-expand';
                expandBtn.id = 'tidal-artists-expand';
                expandBtn.textContent = `Show ${artists.length - 2} more artists...`;
                expandBtn.addEventListener('click', () => {
                    artistsSection.classList.toggle('tidal-artists-collapsed');
                    if (artistsSection.classList.contains('tidal-artists-collapsed')) {
                        expandBtn.textContent = `Show ${artists.length - 2} more artists...`;
                    } else {
                        expandBtn.textContent = 'Show fewer artists';
                    }
                });
                artistsSection.appendChild(expandBtn);
            }
            
            resultsContainer.appendChild(artistsSection);
        }
        
        // Tracks section
        if (tracks && tracks.length > 0) {
            const tracksSection = document.createElement('div');
            tracksSection.className = 'tidal-tracks-section';
            
            const header = document.createElement('div');
            header.className = 'tidal-search-section-header';
            header.textContent = `Tracks (${tracks.length})`;
            tracksSection.appendChild(header);
            
            tracks.forEach(track => {
                const item = createSearchResultItem(track);
                tracksSection.appendChild(item);
            });
            
            resultsContainer.appendChild(tracksSection);
        }
        
        // Show "no results" if empty
        if ((!artists || artists.length === 0) && (!tracks || tracks.length === 0)) {
            resultsContainer.innerHTML = '<div style="padding: 20px; text-align: center; opacity: 0.7;">No results found</div>';
        }

        // Select first item by default
        const items = resultsContainer.querySelectorAll('.tidal-search-result-item');
        if (items.length > 0) {
            items[0].classList.add('selected');
        }
    }
    
    // Create search result item element
    function createSearchResultItem(item) {
        const div = document.createElement('div');
        div.className = 'tidal-search-result-item';
        div.dataset.url = item.url;
        div.dataset.dataTest = item.dataTest;
        div.dataset.type = item.type;
        
        const artwork = document.createElement('img');
        artwork.className = `tidal-search-result-artwork ${item.type}`;
        artwork.src = item.artwork || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiBmaWxsPSIjMzMzIi8+Cjx0ZXh0IHg9IjE2IiB5PSIyMCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEwIiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj4/PC90ZXh0Pgo8L3N2Zz4K';
        div.appendChild(artwork);
        
        const info = document.createElement('div');
        info.className = 'tidal-search-result-info';
        
        const title = document.createElement('div');
        title.className = 'tidal-search-result-title';
        title.textContent = item.type === 'artist' ? item.name : item.title;
        info.appendChild(title);
        
        if (item.type === 'track' && item.artist) {
            const subtitle = document.createElement('div');
            subtitle.className = 'tidal-search-result-subtitle';
            subtitle.textContent = item.artist;
            info.appendChild(subtitle);
        }
        
        div.appendChild(info);
        
        // Add click handler
        div.addEventListener('click', () => {
            playSearchResult(item);
        });
        
        return div;
    }
    
    // Play search result
    function playSearchResult(item) {
        const webview = findTidalWebview();
        if (!webview) return;
        
        console.log('Playing search result:', item);
        
        // For artists: click play button AND navigate to artist page
        // For tracks: click play button
        if (item.type === 'artist') {
            webview.executeScript({
                code: `
                    (function() {
                        const dataTest = '${item.dataTest}';
                        const playBtnDataTest = dataTest + '--play-button';
                        const playBtn = document.querySelector('[data-test="' + playBtnDataTest + '"]');
                        const link = document.querySelector('[data-test="' + dataTest + '"] a');
                        
                        // First click play to start music
                        if (playBtn) {
                            playBtn.click();
                        }
                        
                        // Then navigate to artist page after a short delay
                        setTimeout(() => {
                            if (link) {
                                link.click();
                            }
                        }, 300);
                        
                        return { success: true, message: 'Playing and navigating to artist' };
                    })()
                `
            }, (results) => {
                if (results && results[0]) {
                    console.log('Artist action result:', results[0]);
                }
            });
        } else {
            // For tracks: click play button
            webview.executeScript({
                code: `
                    (function() {
                        const dataTest = '${item.dataTest}';
                        const playBtnDataTest = dataTest + '--play-button';
                        const playBtn = document.querySelector('[data-test="' + playBtnDataTest + '"]');
                        
                        if (playBtn) {
                            playBtn.click();
                            return { success: true, message: 'Clicked play button' };
                        }
                        
                        // Fallback: navigate to URL
                        const link = document.querySelector('[data-test="' + dataTest + '"] a');
                        if (link) {
                            link.click();
                            return { success: true, message: 'Clicked link' };
                        }
                        
                        return { success: false, message: 'No clickable element found' };
                    })()
                `
            }, (results) => {
                if (results && results[0]) {
                    console.log('Play result:', results[0]);
                }
            });
        }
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
                    // UI is already updated in the click handler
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
        const trackInner = widget.querySelector('.tidal-statusbar-track-inner');
        const artistEl = widget.querySelector('.tidal-statusbar-artist');
        const artistInner = widget.querySelector('.tidal-statusbar-artist-inner');
        const timeEl = widget.querySelector('.tidal-statusbar-time');
        const playPauseBtn = widget.querySelector('#tidal-play-pause');
        const playIcon = playPauseBtn.querySelector('.tidal-play-icon');
        const spinner = playPauseBtn.querySelector('.tidal-statusbar-spinner');
        const artworkImg = widget.querySelector('#tidal-artwork');

        // Show/hide loading spinner
        if (isLoading) {
            if (playIcon) playIcon.style.display = 'none';
            if (spinner) spinner.style.display = 'block';
            if (trackInner) trackInner.textContent = 'Loading controller...';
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

        // Update track and artist text
        const title = state.trackTitle || 'Not playing';
        const artist = state.artist || '';
        
        if (trackInner) trackInner.textContent = title;
        if (artistInner) artistInner.textContent = artist;
        timeEl.textContent = `${formatTime(state.currentTime)} / ${formatTime(state.duration)}`;
        
        // Check if text overflows and enable scroll animation
        requestAnimationFrame(() => {
            if (trackEl && trackInner) {
                const trackWidth = trackEl.offsetWidth;
                const trackInnerWidth = trackInner.offsetWidth;
                if (trackInnerWidth > trackWidth) {
                    trackEl.classList.add('overflowing');
                    trackEl.style.setProperty('--container-width', trackWidth + 'px');
                } else {
                    trackEl.classList.remove('overflowing');
                }
            }
            
            if (artistEl && artistInner) {
                const artistWidth = artistEl.offsetWidth;
                const artistInnerWidth = artistInner.offsetWidth;
                if (artistInnerWidth > artistWidth) {
                    artistEl.classList.add('overflowing');
                    artistEl.style.setProperty('--container-width', artistWidth + 'px');
                } else {
                    artistEl.classList.remove('overflowing');
                }
            }
        });
        
        // Use optimistic state if available, otherwise use polled state
        const effectiveIsPlaying = optimisticState.isPlaying !== null ? optimisticState.isPlaying : state.isPlaying;
        const effectiveIsFavorite = optimisticState.isFavorite !== null ? optimisticState.isFavorite : state.isFavorite;
        const effectiveIsShuffle = optimisticState.isShuffle !== null ? optimisticState.isShuffle : state.isShuffle;
        const effectiveRepeatMode = optimisticState.repeatMode !== null ? optimisticState.repeatMode : state.repeatMode;
        const effectiveIsMuted = optimisticState.isMuted !== null ? optimisticState.isMuted : state.isMuted;
        
        // Clear optimistic state once real state confirms (they match)
        if (optimisticState.isPlaying !== null && optimisticState.isPlaying === state.isPlaying) {
            optimisticState.isPlaying = null;
        }
        if (optimisticState.isFavorite !== null && optimisticState.isFavorite === state.isFavorite) {
            optimisticState.isFavorite = null;
        }
        if (optimisticState.isShuffle !== null && optimisticState.isShuffle === state.isShuffle) {
            optimisticState.isShuffle = null;
        }
        if (optimisticState.repeatMode !== null && optimisticState.repeatMode === state.repeatMode) {
            optimisticState.repeatMode = null;
        }
        if (optimisticState.isMuted !== null && optimisticState.isMuted === state.isMuted) {
            optimisticState.isMuted = null;
        }
        
        // Update play/pause icon
        if (playIcon) {
            playIcon.textContent = effectiveIsPlaying ? '⏸' : '▶';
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
            favoriteBtn.textContent = effectiveIsFavorite ? '♥' : '♡';
            favoriteBtn.classList.toggle('active', effectiveIsFavorite);
        }
        
        // Update shuffle button
        const shuffleBtn = widget.querySelector('#tidal-shuffle');
        if (shuffleBtn) {
            shuffleBtn.classList.toggle('active', !!effectiveIsShuffle);
        }

        // Update repeat button
        const repeatBtn = widget.querySelector('#tidal-repeat');
        if (repeatBtn) {
            // Remove all repeat state classes first
            repeatBtn.classList.remove('active', 'repeat-one');
            
            // Add appropriate class based on state
            if (effectiveRepeatMode === 'one') {
                repeatBtn.classList.add('repeat-one');
            } else if (effectiveRepeatMode === 'all') {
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
            if (effectiveIsMuted) {
                svg.setAttribute('d', 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z');
            } else {
                svg.setAttribute('d', 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z');
            }
            muteBtn.classList.toggle('active', effectiveIsMuted);
        }
        
        if (volumeFill && typeof state.volumeLevel === 'number') {
            volumeFill.style.height = `${state.volumeLevel * 100}%`;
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

