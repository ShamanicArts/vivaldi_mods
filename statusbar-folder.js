setTimeout(function() {
// console.log('Status Bar Folders script starting...');

(function() {
// ================================================
// CONFIGURATION - Define your status bar folders here!
// ================================================
const FOLDERS = [
{
name: 'System',
icon: 'https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/folder.svg',
pattern: /Break Mode|Sync not connected|Mail|Calendar Status/i
},
{
name: 'Discord',
icon: 'https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/message-circle.svg',
// Match Discord statusbar container
pattern: /discord-statusbar-wrapper/i
},
{
name: 'Extensions',
icon: '🧩',
pattern: /toolbar-extensions|ExtensionIcon|extensionId/i
},
{
name: 'Tools',
icon: 'https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/file.svg',
pattern: /Capture Page|Page tiling|Page Actions|Reset Zoom|Clock/i
},
{
name: 'Music',
icon: 'https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/music.svg',
// Match Tidal player container specifically
pattern: /tidal-statusbar-wrapper/i
}
// Add more folders here as needed!
];

// ================================================
// SCRIPT - No need to edit below this line
// ================================================

// Create styles for status bar folders
const style = document.createElement('style');
style.id = 'statusbar-folders-style';

let cssRules = `
/* Status bar folder label styling */
.statusbar-folder-label {
display: flex;
align-items: center;
gap: 6px;
padding: 4px 8px;
font-size: 11px;
height: 28px;
cursor: pointer;
user-select: none;
background: transparent;
color: inherit;
border: none;
border-radius: 4px;
transition: background-color 160ms ease;
min-width: 0;
flex-shrink: 0;
}

.statusbar-folder-label:hover {
background: var(--colorBgLight);
}

/* Icon styles for text/emoji icons */
.statusbar-folder-label.has-text-icon::before {
display: inline-block;
transition: transform 160ms linear;
transform-origin: center;
font-size: 12px;
opacity: 0.9;
}

/* Icon styles for image/SVG icons */
.statusbar-folder-label .button-icon.favicon {
color: white !important;
fill: white !important;
filter: brightness(0) invert(1);
}

/* Folder container styling */
.statusbar-folder-container {
display: flex;
align-items: center;
gap: 2px;
}

/* Status bar folder wrapper */
.statusbar-folder-wrapper {
display: flex;
align-items: center;
gap: 2px;
}

/* Separator between folders */
.statusbar-folder-separator {
width: 1px;
height: 16px;
background: var(--colorBorder);
margin: 0 4px;
opacity: 0.5;
}
`;

// Generate CSS rules for each folder
FOLDERS.forEach((folder, index) => {
const folderId = `statusbar-folder-${index}`;
const isIconUrl = folder.icon.startsWith('http');

// We add a class to the label to distinguish text from image icons
const labelClass = isIconUrl ? '' : `has-text-icon`;

cssRules += `
/* Status Bar Folder ${index}: ${folder.name} */
.statusbar-folder-label.${folderId}.${labelClass}::before {
content: "${folder.icon}";
}

html[data-${folderId}-folded="1"] .statusbar-folder-label.${folderId}::before,
html[data-${folderId}-folded="1"] .statusbar-folder-label.${folderId} .button-icon.favicon {
opacity: 0.5;
}

html[data-${folderId}-folded="1"] .button-toolbar.${folderId}-item,
html[data-${folderId}-folded="1"] .button-toolbar.${folderId}-item.active,
html[data-${folderId}-folded="1"] .${folderId}-item.button-toolbar,
html[data-${folderId}-folded="1"] .${folderId}-item.active {
display: none !important;
visibility: hidden !important;
opacity: 0 !important;
pointer-events: none !important;
position: absolute !important;
left: -9999px !important;
width: 0 !important;
height: 0 !important;
overflow: hidden !important;
}

/* Hide text-only elements when folded */
html[data-${folderId}-folded="1"] .button-textonly.${folderId}-item {
display: none !important;
visibility: hidden !important;
opacity: 0 !important;
pointer-events: none !important;
position: absolute !important;
left: -9999px !important;
width: 0 !important;
height: 0 !important;
overflow: hidden !important;
}

/* Special handling for tidal-statusbar-wrapper */
html[data-${folderId}-folded="1"] .tidal-statusbar-wrapper.${folderId}-item {
display: none !important;
visibility: hidden !important;
opacity: 0 !important;
pointer-events: none !important;
position: absolute !important;
left: -9999px !important;
width: 0 !important;
height: 0 !important;
overflow: hidden !important;
}

/* Special handling for discord-statusbar-wrapper */
html[data-${folderId}-folded="1"] .discord-statusbar-wrapper.${folderId}-item {
display: none !important;
visibility: hidden !important;
opacity: 0 !important;
pointer-events: none !important;
position: absolute !important;
left: -9999px !important;
width: 0 !important;
height: 0 !important;
overflow: hidden !important;
}

/* Special handling for toolbar-extensions */
html[data-${folderId}-folded="1"] .toolbar-extensions.${folderId}-item {
display: none !important;
visibility: hidden !important;
opacity: 0 !important;
pointer-events: none !important;
position: absolute !important;
left: -9999px !important;
width: 0 !important;
height: 0 !important;
overflow: hidden !important;
}

`;

// Music-specific ordering: ensure items before label when expanded (folder index 4 now, since Extensions is index 2 and Tools is index 3)
if (folder.name === 'Music') {
cssRules += `
html:not([data-statusbar-folder-4-folded="1"]) .statusbar-folder-4-item {
  order: 0;
}
html:not([data-statusbar-folder-4-folded="1"]) .statusbar-folder-4-wrapper {
  order: 1;
}
`;
}
});

style.textContent = cssRules;
document.head.appendChild(style);

// Find status bar container
const statusBar = document.querySelector('.toolbar.toolbar-statusbar');
if (!statusBar) {

return;
}

// Function to check if button matches a pattern
function matchesPattern(element, pattern) {
// Check button name attribute
const buttonName = element.getAttribute('name');
if (buttonName && pattern.test(buttonName)) {
return true;
}

// Check button title attribute
const button = element.querySelector('button');
if (button) {
const title = button.getAttribute('title') || button.getAttribute('aria-label') || '';
if (pattern.test(title)) {
return true;
}
}

// Check for specific class names
const className = element.className || element.baseVal || '';
if (pattern.test(className)) {
return true;
}

// Check for text content in text-only elements
if (element.classList.contains('button-textonly')) {
const textContent = element.textContent || '';
if (pattern.test(textContent)) {
return true;
}
}

return false;
}


// Function to tag elements for a specific folder
function tagElementsForFolder(folderId, pattern) {
    const allElements = Array.from(statusBar.children);
    allElements.forEach(element => {
        // Skip if already tagged, is a folder element, or is Settings (leave it alone)
        if (element.classList.contains(`${folderId}-item`) || 
            element.classList.contains('statusbar-folder-wrapper') ||
            element.classList.contains('statusbar-folder-separator') ||
            element.getAttribute('name') === 'Settings') {
            return;
        }

        if (matchesPattern(element, pattern)) {
            element.classList.add(`${folderId}-item`);
            
        }
    });
}



// Track all created elements for cleanup
const createdElements = [];

// Find Settings button to position System folder after it
const settingsButton = statusBar.querySelector('[name="Settings"]');
const settingsWrapper = settingsButton ? settingsButton.parentElement : null;

FOLDERS.forEach((folder, index) => {
const folderId = `statusbar-folder-${index}`;

// Check if folder already exists
if (document.getElementById(`${folderId}-toggle`)) {

return;
}

// Initial tagging
tagElementsForFolder(folderId, folder.pattern);

// Create input toggle
const toggle = document.createElement('input');
toggle.type = 'checkbox';
toggle.id = `${folderId}-toggle`;
toggle.style.display = 'none';
toggle.checked = false; // default collapsed

// Function to sync data attribute
const syncAttr = (sourceLabel) => {
if (toggle.checked) {
    document.documentElement.removeAttribute(`data-${folderId}-folded`);

} else {
    document.documentElement.setAttribute(`data-${folderId}-folded`, '1');

}

};

toggle.addEventListener('change', (e) => syncAttr('change'));
syncAttr('init');


// Create label element
const labelWrapper = document.createElement('div');
labelWrapper.className = `statusbar-folder-label ${folderId}`;
labelWrapper.setAttribute('role', 'button');
labelWrapper.setAttribute('tabindex', '0');
labelWrapper.setAttribute('title', folder.name);

// Check if the icon is a URL
if (folder.icon.startsWith('http')) {
// If it's a URL, create an IMG tag
const iconImg = document.createElement('img');
iconImg.className = 'button-icon favicon';
iconImg.width = 12;
iconImg.height = 12;
iconImg.setAttribute('aria-hidden', 'true');
iconImg.src = folder.icon;
labelWrapper.appendChild(iconImg);
} else {
// If it's an emoji/text, add a class to the label so CSS can add it with ::before
labelWrapper.classList.add('has-text-icon');
}

// Clicking or pressing Enter/Space toggles
labelWrapper.addEventListener('click', () => {
    toggle.checked = !toggle.checked;
    syncAttr('click');
});
labelWrapper.addEventListener('keydown', (e) => {
if (e.key === 'Enter' || e.key === ' ') {
 e.preventDefault();
 toggle.checked = !toggle.checked;
 syncAttr('keydown');
}
});

// Create folder wrapper
const folderWrapper = document.createElement('div');
folderWrapper.className = `statusbar-folder-wrapper ${folderId}-wrapper`;
folderWrapper.appendChild(labelWrapper);

// Position folders correctly
if (index === 0) {
// System folder - insert after Settings button
if (settingsWrapper && settingsWrapper.nextSibling) {
statusBar.insertBefore(toggle, settingsWrapper.nextSibling);
statusBar.insertBefore(folderWrapper, settingsWrapper.nextSibling);
} else {
statusBar.appendChild(toggle);
statusBar.appendChild(folderWrapper);
}
} else if (folder.name === 'Discord') {
    // Discord folder - position on left after System, stay in place (don't relocate)
    const systemFolderWrapper = statusBar.querySelector('.statusbar-folder-0-wrapper');
    if (systemFolderWrapper && systemFolderWrapper.nextSibling) {
        statusBar.insertBefore(toggle, systemFolderWrapper.nextSibling);
        statusBar.insertBefore(folderWrapper, systemFolderWrapper.nextSibling);
    } else {
        statusBar.appendChild(toggle);
        statusBar.appendChild(folderWrapper);
}
    // No relocate logic - Discord folder stays in place after System
} else if (folder.name === 'Extensions') {
    // Extensions - find last extension item and insert label after it
    const children = Array.from(statusBar.children);
    let lastItem = null;
    children.forEach(el => {
        if (el.classList && el.classList.contains(`${folderId}-item`)) {
            lastItem = el;
        }
    });
    
    if (lastItem && lastItem.nextSibling) {
        statusBar.insertBefore(toggle, lastItem.nextSibling);
        statusBar.insertBefore(folderWrapper, lastItem.nextSibling);
    } else {
        statusBar.appendChild(toggle);
        statusBar.appendChild(folderWrapper);
    }
} else if (folder.name === 'Tools') {
    // Tools - find last tool item and insert label after it
    const children = Array.from(statusBar.children);
    let lastItem = null;
    children.forEach(el => {
        if (el.classList && el.classList.contains(`${folderId}-item`)) {
            lastItem = el;
        }
    });
    
    if (lastItem && lastItem.nextSibling) {
        statusBar.insertBefore(toggle, lastItem.nextSibling);
        statusBar.insertBefore(folderWrapper, lastItem.nextSibling);
    } else {
        statusBar.appendChild(toggle);
        statusBar.appendChild(folderWrapper);
    }
} else if (folder.name === 'Music') {
    // Initially append Music label at end
    statusBar.appendChild(toggle);
    statusBar.appendChild(folderWrapper);

    const relocate = () => {
        const children = Array.from(statusBar.children);
        let lastItem = null;
        children.forEach(el => {
            if (el.classList && el.classList.contains(`${folderId}-item`)) {
                lastItem = el;
            }
        });

        if (!lastItem) { return false; }

        const after = lastItem.nextSibling;

        if (after !== folderWrapper && after !== toggle) {
            statusBar.insertBefore(toggle, after);
            statusBar.insertBefore(folderWrapper, after);
            console.log('[statusbar-folders] relocate(Music): moved after lastItem');
        } else {
            console.log('[statusbar-folders] relocate(Music): already positioned');
        }
        return true;
    };

    if (!relocate()) {
        const mo = new MutationObserver(() => {
            // Ensure new elements are tagged for Music before relocating
            tagElementsForFolder(folderId, folder.pattern);
            if (relocate()) {
                mo.disconnect();
            }
        });
        mo.observe(statusBar, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
} else {
    // Any other folders - append to end
    statusBar.appendChild(toggle);
    statusBar.appendChild(folderWrapper);
}




createdElements.push(toggle, folderWrapper);

// Watch for new elements
const observer = new MutationObserver(() => {
tagElementsForFolder(folderId, folder.pattern);
});
observer.observe(statusBar, {
childList: true,
subtree: true,
attributes: true,
attributeFilter: ['class', 'title', 'aria-label', 'name']
});
});



// Expose helper to toggle folders programmatically
window.statusbarToggleFolders = (folderIndex) => {
const folderId = `statusbar-folder-${folderIndex}`;
const toggle = document.getElementById(`${folderId}-toggle`);
if (toggle) {
toggle.checked = !toggle.checked;
toggle.dispatchEvent(new Event('change'));
}
};
})();

}, 1000);