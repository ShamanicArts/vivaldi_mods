setTimeout(function() {
console.log('AI Folder script starting...');

(function() {
// ================================================
// CONFIGURATION - Define your folders here!
// ================================================
const FOLDERS = [
{
name: "AI Tools",
icon: "\u2728",
pattern: new RegExp("AI Studio|gemini|ChatGPT|Claude|kimi|z.ai|deepseek|T3 Chat|aistudio|chatgpt|claude|t3\\.chat", "i")
},
{
name: "Social",
icon: "\ud83d\udcac",
pattern: new RegExp("twitter|x\\.com|bluesky|bsky|farcaster|warpcast|mastodon", "i")
},
{
name: "Vivaldi",
icon: "https://vivaldi.com/wp-content/themes/vivaldicom-theme/img/press/icons/vivaldi_icon.png",
pattern: new RegExp("Downloads|History|Notes|Translate|Feeds|Windows and Tabs|Reading List|Sessions|Bookmarks|Vivaldi", "i")
}
];

// ================================================
// SCRIPT - No need to edit below this line
// ================================================

// Create styles for all folders
const style = document.createElement('style');
style.id = 'viv-sidebar-folder-style';

let cssRules = `
/* Folder label styled to match toolbar */
.folder-label-toolbar {
display: flex;
align-items: center;
gap: 6px;
padding: 6px 8px;
font-size: 12px;
height: 36px;
cursor: pointer;
user-select: none;
background: transparent;
color: inherit;
border: none;
}

/* Icon styles for text/emoji icons */
.folder-label-toolbar.has-text-icon::before {
display: inline-block;
transition: transform 160ms linear;
transform-origin: center;
font-size: 14px;
opacity: 0.9;
}

/* Icon styles for image icons */
.folder-label-toolbar .button-icon.favicon {
opacity: 0.9;
transition: opacity 160ms linear;
}

`;

// Generate CSS rules for each folder
FOLDERS.forEach((folder, index) => {
const folderId = `folder-${index}`;
const isIconUrl = folder.icon.startsWith('http');

// We add a class to the label to distinguish text from image icons
const labelClass = isIconUrl ? '' : `has-text-icon`;

cssRules += `
/* Folder ${index}: ${folder.name} */
.folder-label-toolbar.${folderId}.${labelClass}::before {
content: "${folder.icon}";
}

html[data-${folderId}-folded="1"] .folder-label-toolbar.${folderId}::before,
html[data-${folderId}-folded="1"] .folder-label-toolbar.${folderId} .button-icon.favicon {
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

`;
});

style.textContent = cssRules;
document.head.appendChild(style);

// Find the toolbar container
const toolbar = document.querySelector('.toolbar.toolbar-panel, .toolbar-panel, #switch .toolbar-panel, .toolbar.toolbar-panel.toolbar-medium');
if (!toolbar) {
console.warn('Sidebar toolbar container not found. Trying fallback selectors...');
}
const container = toolbar || document.querySelector('#panels') || document.querySelector('#panels-container') || document.querySelector('.button-toolbar')?.parentElement;
if (!container) {
  // Vivaldi builds the sidebar asynchronously in each browser window.  A one-shot
  // initialization leaves folders missing permanently in a slower window.
  console.warn('Sidebar toolbar is not ready; retrying folder initialization.');
  setTimeout(() => {
    const retry = document.createElement('script');
    retry.src = `sidebar-folder.js?retry=${Date.now()}`;
    retry.dataset.vivSidebarFolderRetry = '1';
    document.head.appendChild(retry);
    retry.remove();
  }, 250);
  return;
}

// Function to check if button matches a pattern
function matchesPattern(buttonWrapper, pattern) {
const btn = buttonWrapper.querySelector('button');
if (!btn) return false;

const title = (btn.getAttribute('title') || btn.getAttribute('aria-label') || btn.name || btn.textContent || '').trim();
return pattern.test(title);
}

// Function to tag buttons for a specific folder
function tagButtonsForFolder(folderId, pattern) {
const buttonWrappers = Array.from(container.querySelectorAll('.button-toolbar'));
buttonWrappers.forEach(div => {
if (div.classList.contains(`${folderId}-item`)) return; // already tagged
if (div.classList.contains('folder-button-wrapper')) return; // skip folder buttons

if (matchesPattern(div, pattern)) {
div.classList.add(`${folderId}-item`);
const btn = div.querySelector('button');
const title = btn ? (btn.getAttribute('title') || btn.getAttribute('aria-label') || '').trim() : 'Unknown';
console.log(`Tagged button for ${folderId}:`, title);
}
});
}

// Track all created elements for cleanup
const createdElements = [];

// Create folders in reverse order (so they appear in the order defined)
let insertBeforeEl = container.querySelector('.button-toolbar');

FOLDERS.forEach((folder, index) => {
const folderId = `folder-${index}`;

// Check if toggle already exists
if (document.getElementById(`${folderId}-toggle`)) {
console.log(`Folder ${folderId} already exists, skipping...`);
return;
}

// Initial tagging
tagButtonsForFolder(folderId, folder.pattern);

// Create input toggle
const toggle = document.createElement('input');
toggle.type = 'checkbox';
toggle.id = `${folderId}-toggle`;
toggle.style.display = 'none';
toggle.checked = true; // default expanded

// Function to sync data attribute
const syncAttr = () => {
if (toggle.checked) {
document.documentElement.setAttribute(`data-${folderId}-folded`, '1');
} else {
document.documentElement.removeAttribute(`data-${folderId}-folded`);
}
};
toggle.addEventListener('change', syncAttr);
syncAttr();

// Create label element
const labelWrapper = document.createElement('div');
labelWrapper.className = `folder-label-toolbar ${folderId}`;
labelWrapper.setAttribute('role', 'button');
labelWrapper.setAttribute('tabindex', '0');
labelWrapper.setAttribute('title', folder.name);

// *** THIS IS THE KEY CHANGE ***
// Check if the icon is a URL
if (folder.icon.startsWith('http')) {
    // If it's a URL, create an IMG tag
    const iconImg = document.createElement('img');
    iconImg.className = 'button-icon favicon'; // Use Vivaldi's own classes
    iconImg.width = 16;
    iconImg.height = 16;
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
syncAttr();
});
labelWrapper.addEventListener('keydown', (e) => {
if (e.key === 'Enter' || e.key === ' ') {
e.preventDefault();
toggle.checked = !toggle.checked;
syncAttr();
}
});

// Find first button for this folder to insert before
const folderButtons = container.querySelectorAll(`.button-toolbar.${folderId}-item`);
const thisInsertPoint = folderButtons[0] || insertBeforeEl;

// Insert toggle and label
if (thisInsertPoint) {
container.insertBefore(toggle, thisInsertPoint);
const wrapperDiv = document.createElement('div');
wrapperDiv.className = 'button-toolbar folder-button-wrapper';
wrapperDiv.style.pointerEvents = 'auto';
wrapperDiv.appendChild(labelWrapper);
container.insertBefore(wrapperDiv, thisInsertPoint);
console.log(`Inserted folder "${folder.name}" (${folderId})`);

createdElements.push(toggle, wrapperDiv);
}

// Watch for new buttons
const observer = new MutationObserver(() => {
tagButtonsForFolder(folderId, folder.pattern);
});
observer.observe(container, {
childList: true,
subtree: true,
attributes: true,
attributeFilter: ['class', 'title', 'aria-label']
});
});

console.log(`${FOLDERS.length} sidebar folders created successfully!`);

// Expose helper to toggle folders programmatically
window.vivToggleFolders = (folderIndex) => {
const folderId = `folder-${folderIndex}`;
const toggle = document.getElementById(`${folderId}-toggle`);
if (toggle) {
toggle.checked = !toggle.checked;
toggle.dispatchEvent(new Event('change'));
}
};
})();

}, 1000);