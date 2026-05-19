const state = {
  config: null,
  status: null,
  audit: null,
  logs: null,
};

const els = {};

window.addEventListener('DOMContentLoaded', async () => {
  bindElements();
  bindGlobalActions();
  await refreshAll();
});

function bindElements() {
  [
    'banner',
    'status-environment',
    'status-generated',
    'status-install',
    'assets-list',
    'sidebar-settings',
    'sidebar-folders',
    'statusbar-settings',
    'statusbar-folders',
    'widget-settings',
    'json-editor',
    'audit-summary',
    'dashboard-log',
    'runtime-errors-log',
    'refresh-all',
    'save-config',
    'install-default',
    'add-asset',
    'add-sidebar-folder',
    'add-statusbar-folder',
    'refresh-audit',
    'refresh-logs',
    'sync-json',
    'apply-json',
  ].forEach((id) => {
    els[id] = document.getElementById(id);
  });
}

function bindGlobalActions() {
  els['refresh-all'].addEventListener('click', refreshAll);
  els['save-config'].addEventListener('click', saveConfig);
  els['install-default'].addEventListener('click', installDefault);
  els['add-asset'].addEventListener('click', () => addAsset());
  els['add-sidebar-folder'].addEventListener('click', () => addFolder('sidebar_folder'));
  els['add-statusbar-folder'].addEventListener('click', () => addFolder('statusbar_folder'));
  els['refresh-audit'].addEventListener('click', refreshAudit);
  els['refresh-logs'].addEventListener('click', refreshLogs);
  els['sync-json'].addEventListener('click', syncJsonEditor);
  els['apply-json'].addEventListener('click', applyJsonEditor);
}

async function refreshAll() {
  try {
    const [status, config, audit, logs] = await Promise.all([
      fetchJson('/api/status'),
      fetchJson('/api/config'),
      fetchJson('/api/audit'),
      fetchJson('/api/logs'),
    ]);
    state.status = status;
    state.config = config;
    state.audit = audit;
    state.logs = logs;
    renderAll();
    showBanner('Dashboard data refreshed.', 'success');
  } catch (error) {
    console.error(error);
    showBanner(`Refresh failed: ${error.message}`, 'error');
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `${response.status} ${response.statusText}`);
  }
  return response.json();
}

function renderAll() {
  renderStatus();
  renderAssets();
  renderFolderSettings();
  renderFolders('sidebar_folder', els['sidebar-folders']);
  renderFolders('statusbar_folder', els['statusbar-folders']);
  renderWidgets();
  renderAudit();
  renderLogs();
  syncJsonEditor();
}

function renderStatus() {
  renderKvList(els['status-environment'], {
    'Repo Root': state.status.repo_root,
    'Config JSON': state.status.config_json_path,
    'Config JS': state.status.config_js_path,
    'Window HTML': state.status.window_html_path,
    'Auth Mode': state.status.graphical_auth_mode,
    'GUI Auth': badge(state.status.graphical_auth_available),
  }, true);

  renderKvList(els['status-generated'], {
    'Config JSON': badge(state.status.generated_files.config_json),
    'Config JS': badge(state.status.generated_files.config_js),
    'Window HTML': badge(state.status.generated_files.window_html),
    'Asset Count': String(state.status.asset_count),
  }, true);

  renderKvList(els['status-install'], {
    'Target Path': state.status.vivaldi_target_path,
    'Target Exists': badge(state.status.vivaldi_target_exists),
    'Target Writable': badge(state.status.vivaldi_target_writable),
    'Backup Exists': badge(state.status.vivaldi_backup_exists),
    'GUI Prompt Status': escapeHtml(state.status.graphical_auth_message),
    'Manual Install': `<code>${escapeHtml(state.status.manual_install_command)}</code>`,
  }, true);
}

function renderKvList(container, data, allowHtml = false) {
  container.innerHTML = '';
  Object.entries(data).forEach(([key, value]) => {
    const dt = document.createElement('dt');
    dt.textContent = key;
    const dd = document.createElement('dd');
    if (allowHtml) {
      dd.innerHTML = value;
    } else {
      dd.textContent = value;
    }
    container.append(dt, dd);
  });
}

function badge(value) {
  if (value === true) return '<span class="pill ok">yes</span>';
  if (value === false) return '<span class="pill danger">no</span>';
  return `<span class="pill">${escapeHtml(String(value))}</span>`;
}

function renderAssets() {
  const container = els['assets-list'];
  container.innerHTML = '';
  state.config.assets.forEach((asset, index) => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.appendChild(itemHeader(asset.label || asset.file, index, state.config.assets.length, {
      onMoveUp: () => moveItem(state.config.assets, index, -1),
      onMoveDown: () => moveItem(state.config.assets, index, 1),
      onRemove: asset.managed ? null : () => removeItem(state.config.assets, index),
      disableMove: !!asset.managed,
    }));

    const grid = document.createElement('div');
    grid.className = 'asset-grid';
    grid.append(
      textField('Label', asset.label, (value) => asset.label = value),
      textField('File', asset.file, (value) => asset.file = value),
      selectField('Type', asset.type, [
        ['script', 'Script'],
        ['stylesheet', 'Stylesheet'],
      ], (value) => asset.type = value),
      checkboxField('Enabled', asset.enabled, (value) => asset.enabled = value),
      checkboxField('Managed', asset.managed, (value) => asset.managed = value),
      textField('ID', asset.id, (value) => asset.id = value),
      textareaField('Description', asset.description || '', (value) => asset.description = value),
    );
    card.appendChild(grid);
    container.appendChild(card);
  });
}

function renderFolderSettings() {
  renderInlineSettings(els['sidebar-settings'], [
    checkboxField('Sidebar folders enabled', state.config.mods.sidebar_folder.enabled, (value) => state.config.mods.sidebar_folder.enabled = value),
    numberField('Sidebar start delay (ms)', state.config.mods.sidebar_folder.start_delay_ms, (value) => state.config.mods.sidebar_folder.start_delay_ms = value),
  ]);

  renderInlineSettings(els['statusbar-settings'], [
    checkboxField('Status bar folders enabled', state.config.mods.statusbar_folder.enabled, (value) => state.config.mods.statusbar_folder.enabled = value),
    numberField('Status bar start delay (ms)', state.config.mods.statusbar_folder.start_delay_ms, (value) => state.config.mods.statusbar_folder.start_delay_ms = value),
  ]);
}

function renderInlineSettings(container, fields) {
  container.innerHTML = '';
  fields.forEach((field) => container.appendChild(field));
}

function renderFolders(key, container) {
  container.innerHTML = '';
  const folders = state.config.mods[key].folders;
  folders.forEach((folder, index) => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.appendChild(itemHeader(folder.name || folder.id || `Folder ${index + 1}`, index, folders.length, {
      onMoveUp: () => moveItem(folders, index, -1),
      onMoveDown: () => moveItem(folders, index, 1),
      onRemove: () => removeItem(folders, index),
    }));

    const grid = document.createElement('div');
    grid.className = 'folder-grid';
    grid.append(
      textField('Name', folder.name, (value) => folder.name = value),
      textField('Stable ID', folder.id, (value) => folder.id = value),
      textField('Icon / URL', folder.icon, (value) => folder.icon = value),
      textField('Regex Flags', folder.flags || 'i', (value) => folder.flags = value),
      textareaField('Regex Pattern', folder.pattern, (value) => folder.pattern = value),
      selectField('Placement', folder.placement || 'append', [
        ['append', 'Append'],
        ['after-settings', 'After Settings'],
        ['after-last-matched', 'After Last Matched Item'],
        ['after-folder:system', 'After Folder: system'],
        ['after-folder:discord', 'After Folder: discord'],
        ['after-folder:extensions', 'After Folder: extensions'],
        ['after-folder:tools', 'After Folder: tools'],
        ['after-folder:music', 'After Folder: music'],
      ], (value) => folder.placement = value),
      checkboxField('Enabled', folder.enabled !== false, (value) => folder.enabled = value),
      checkboxField('Default folded', !!folder.default_folded, (value) => folder.default_folded = value),
    );

    if (key === 'sidebar_folder') {
      const placementField = grid.querySelector('.field select')?.parentElement;
      if (placementField) placementField.style.display = 'none';
    }

    card.appendChild(grid);
    container.appendChild(card);
  });
}

function renderWidgets() {
  const container = els['widget-settings'];
  container.innerHTML = '';
  const discord = state.config.mods.discord_statusbar;
  const tidal = state.config.mods.tidal_statusbar;
  container.append(
    checkboxField('Discord widget enabled', discord.enabled, (value) => discord.enabled = value),
    numberField('Discord start delay (ms)', discord.start_delay_ms, (value) => discord.start_delay_ms = value),
    numberField('Discord update interval (ms)', discord.update_interval_ms, (value) => discord.update_interval_ms = value),
    checkboxField('TIDAL widget enabled', tidal.enabled, (value) => tidal.enabled = value),
    numberField('TIDAL start delay (ms)', tidal.start_delay_ms, (value) => tidal.start_delay_ms = value),
    numberField('TIDAL update interval (ms)', tidal.update_interval_ms, (value) => tidal.update_interval_ms = value),
    numberField('TIDAL max title length', tidal.max_title_length, (value) => tidal.max_title_length = value),
    numberField('TIDAL min spinner duration (ms)', tidal.min_spinner_duration_ms, (value) => tidal.min_spinner_duration_ms = value),
  );
}

function renderAudit() {
  const container = els['audit-summary'];
  container.innerHTML = '';
  state.audit.scripts.forEach((script) => {
    const card = document.createElement('div');
    card.className = 'audit-card';
    card.innerHTML = `
      <h3>${escapeHtml(script.file)}</h3>
      <ul>
        <li>Lines: ${escapeHtml(String(script.line_count))}</li>
        <li>querySelector: ${escapeHtml(String(script.query_selector_count))}</li>
        <li>querySelectorAll: ${escapeHtml(String(script.query_selector_all_count))}</li>
        <li>MutationObserver: ${escapeHtml(String(script.mutation_observer_count))}</li>
        <li>setTimeout: ${escapeHtml(String(script.set_timeout_count))}</li>
      </ul>
    `;
    container.appendChild(card);
  });
}

function renderLogs() {
  els['dashboard-log'].textContent = state.logs.dashboard_log || '(no dashboard logs yet)';
  els['runtime-errors-log'].textContent = state.logs.runtime_errors || '(no runtime errors yet)';
}

function textField(label, value, onInput) {
  const wrapper = fieldWrapper(label);
  const input = document.createElement('input');
  input.type = 'text';
  input.value = value ?? '';
  input.addEventListener('input', (event) => onInput(event.target.value));
  wrapper.appendChild(input);
  return wrapper;
}

function numberField(label, value, onInput) {
  const wrapper = fieldWrapper(label);
  const input = document.createElement('input');
  input.type = 'number';
  input.value = Number.isFinite(value) ? String(value) : '0';
  input.addEventListener('input', (event) => onInput(Number(event.target.value || 0)));
  wrapper.appendChild(input);
  return wrapper;
}

function textareaField(label, value, onInput) {
  const wrapper = fieldWrapper(label);
  const input = document.createElement('textarea');
  input.value = value ?? '';
  input.addEventListener('input', (event) => onInput(event.target.value));
  wrapper.appendChild(input);
  return wrapper;
}

function selectField(label, value, options, onInput) {
  const wrapper = fieldWrapper(label);
  const select = document.createElement('select');
  options.forEach(([optionValue, optionLabel]) => {
    const option = document.createElement('option');
    option.value = optionValue;
    option.textContent = optionLabel;
    select.appendChild(option);
  });
  select.value = value ?? options[0][0];
  select.addEventListener('change', (event) => onInput(event.target.value));
  wrapper.appendChild(select);
  return wrapper;
}

function checkboxField(label, value, onInput) {
  const wrapper = fieldWrapper(label);
  wrapper.classList.add('checkbox-row');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = !!value;
  input.addEventListener('change', (event) => onInput(event.target.checked));
  const text = document.createElement('span');
  text.textContent = label;
  wrapper.innerHTML = '';
  wrapper.append(input, text);
  return wrapper;
}

function fieldWrapper(label) {
  const wrapper = document.createElement('div');
  wrapper.className = 'field';
  const title = document.createElement('label');
  title.textContent = label;
  wrapper.appendChild(title);
  return wrapper;
}

function itemHeader(title, index, length, options = {}) {
  const header = document.createElement('div');
  header.className = 'item-header';

  const titleEl = document.createElement('div');
  titleEl.className = 'item-title';
  titleEl.textContent = title;

  const actions = document.createElement('div');
  actions.className = 'item-actions';

  actions.appendChild(actionButton('Up', options.onMoveUp, options.disableMove || index === 0));
  actions.appendChild(actionButton('Down', options.onMoveDown, options.disableMove || index === length - 1));
  if (options.onRemove) {
    actions.appendChild(actionButton('Remove', options.onRemove, false, 'button button-danger'));
  }

  header.append(titleEl, actions);
  return header;
}

function actionButton(label, handler, disabled = false, className = 'button button-secondary') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.disabled = disabled;
  if (handler) {
    button.addEventListener('click', () => {
      handler();
      renderAll();
    });
  }
  return button;
}

function moveItem(list, index, delta) {
  const nextIndex = index + delta;
  if (nextIndex < 0 || nextIndex >= list.length) return;
  const [item] = list.splice(index, 1);
  list.splice(nextIndex, 0, item);
}

function removeItem(list, index) {
  list.splice(index, 1);
}

function addAsset() {
  state.config.assets.push({
    id: `asset-${Date.now()}`,
    label: 'New Asset',
    file: 'new-mod.js',
    type: 'script',
    enabled: true,
    managed: false,
    description: '',
  });
  renderAll();
}

function addFolder(key) {
  state.config.mods[key].folders.push({
    id: `folder-${Date.now()}`,
    name: 'New Folder',
    icon: '📁',
    pattern: 'replace-me',
    flags: 'i',
    enabled: true,
    default_folded: key === 'statusbar_folder',
    placement: key === 'statusbar_folder' ? 'append' : null,
  });
  renderAll();
}

function syncJsonEditor() {
  els['json-editor'].value = JSON.stringify(state.config, null, 2);
}

function applyJsonEditor() {
  try {
    state.config = JSON.parse(els['json-editor'].value);
    renderAll();
    showBanner('Advanced JSON applied to the form state.', 'success');
  } catch (error) {
    showBanner(`JSON parse failed: ${error.message}`, 'error');
  }
}

async function saveConfig() {
  try {
    const response = await fetchJson('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.config),
    });
    state.config = response.config;
    state.status = await fetchJson('/api/status');
    state.audit = await fetchJson('/api/audit');
    renderAll();
    showBanner('Config saved and managed files regenerated.', 'success');
  } catch (error) {
    console.error(error);
    showBanner(`Save failed: ${error.message}`, 'error');
  }
}

async function installDefault() {
  const button = els['install-default'];
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = 'Waiting for auth…';
  showBanner('Install requested. If sudo is required, a graphical password prompt should appear now.', 'success');

  try {
    const result = await fetchJson('/api/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target_path: null }),
    });
    if (result.ok) {
      const suffix = result.auth_mode && result.auth_mode !== 'direct' ? ` via ${result.auth_mode}` : '';
      showBanner(`Install completed for ${result.target_path}${suffix}.`, 'success');
    } else if (result.reason === 'requires-sudo') {
      showBanner(`${result.message} Manual command: ${result.manual_install_command}`, 'error');
    } else if (result.reason === 'authentication-cancelled' || result.reason === 'authentication-failed') {
      showBanner(result.message || 'Authentication did not complete, so the install was not run.', 'error');
    } else {
      showBanner(`Install failed. ${result.stderr || result.message || 'Unknown error.'}`, 'error');
    }
    await refreshLogs(false);
    state.status = await fetchJson('/api/status');
    renderStatus();
  } catch (error) {
    console.error(error);
    showBanner(`Install failed: ${error.message}`, 'error');
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

async function refreshAudit() {
  try {
    state.audit = await fetchJson('/api/audit');
    renderAudit();
    showBanner('Audit refreshed.', 'success');
  } catch (error) {
    showBanner(`Audit refresh failed: ${error.message}`, 'error');
  }
}

async function refreshLogs(notify = true) {
  try {
    state.logs = await fetchJson('/api/logs');
    renderLogs();
    if (notify) {
      showBanner('Logs refreshed.', 'success');
    }
  } catch (error) {
    showBanner(`Log refresh failed: ${error.message}`, 'error');
  }
}

function showBanner(message, type = 'success') {
  els['banner'].textContent = message;
  els['banner'].className = `banner ${type}`;
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
