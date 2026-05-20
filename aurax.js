/* ═══════════════════════════════════════════
   AURAX — js/aurax.js
   Tab manager, editor, panels, settings
═══════════════════════════════════════════ */

'use strict';

/* ─── State ─── */
let tabs = [];
let activeTabId = null;
let tabCounter = 1;
let editor = null;

/* ─── DOM refs ─── */
const tabsList      = document.getElementById('tabs-list');
const tabAddBtn     = document.getElementById('tab-add');
const editorWrap    = document.getElementById('editor-wrap');
const btnExecute    = document.getElementById('btn-execute');
const btnClear      = document.getElementById('btn-clear');
const btnCopy       = document.getElementById('btn-copy');
const btnAttach     = document.getElementById('btn-attach');
const lineCount     = document.getElementById('line-count');
const toast         = document.getElementById('toast');
const sbIcons       = document.querySelectorAll('.sb-icon');
const statusDot     = document.getElementById('status-dot');
const shReload      = document.getElementById('sh-reload');
const scriptHubFrame= document.getElementById('scripthub-frame');
const themeSelect   = document.getElementById('theme-select');
const fontSizeRange = document.getElementById('font-size-range');
const fontSizeVal   = document.getElementById('font-size-val');
const swatches      = document.querySelectorAll('.swatch');
const toggleBrackets= document.getElementById('toggle-brackets');
const toggleAnim    = document.getElementById('toggle-anim');
const panels        = document.querySelectorAll('.panel');

/* ═══════════════════════════════════════════
   CODEMIRROR INIT
═══════════════════════════════════════════ */
function initEditor() {
  editor = CodeMirror.fromTextArea(document.getElementById('cm-editor'), {
    mode: 'lua',
    theme: 'default',
    lineNumbers: true,
    matchBrackets: true,
    autoCloseBrackets: true,
    indentUnit: 2,
    tabSize: 2,
    lineWrapping: false,
    autofocus: true,
    extraKeys: {
      'Tab': (cm) => cm.replaceSelection('  ', 'end'),
      'Ctrl-Enter': () => executeScript(),
    },
  });

  // Force full-height
  editor.setSize('100%', '100%');

  // Cursor position display
  editor.on('cursorActivity', updateLineCount);

  // Default content
  editor.setValue(
`-- AuraX | Script Editor
-- Pressione Ctrl+Enter para executar

local Players = game:GetService("Players")
local LocalPlayer = Players.LocalPlayer

print("AuraX carregado para:", LocalPlayer.Name)
`
  );
}

function updateLineCount() {
  const cursor = editor.getCursor();
  lineCount.textContent = `Linha ${cursor.line + 1}, Col ${cursor.ch + 1}`;
}

/* ═══════════════════════════════════════════
   TAB MANAGER
═══════════════════════════════════════════ */
function createTab(name, content = '') {
  const id = `tab_${Date.now()}_${tabCounter++}`;
  const tab = { id, name: name || `Script ${tabCounter - 1}`, content };
  tabs.push(tab);
  renderTab(tab);
  switchTab(id);
  return tab;
}

function renderTab(tab) {
  const el = document.createElement('div');
  el.className = 'tab-item';
  el.dataset.id = tab.id;

  el.innerHTML = `
    <span class="tab-name" title="${tab.name}">${tab.name}</span>
    <button class="tab-close" title="Fechar aba">✕</button>
  `;

  // Switch on click
  el.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('tab-close')) return;
    switchTab(tab.id);
  });

  // Double-click to rename
  el.addEventListener('dblclick', (e) => {
    if (e.target.classList.contains('tab-close')) return;
    startRename(el, tab);
  });

  // Close button
  el.querySelector('.tab-close').addEventListener('click', (e) => {
    e.stopPropagation();
    closeTab(tab.id);
  });

  tabsList.appendChild(el);
}

function switchTab(id) {
  // Save current tab content
  if (activeTabId && editor) {
    const current = tabs.find(t => t.id === activeTabId);
    if (current) current.content = editor.getValue();
  }

  activeTabId = id;

  // Update tab UI
  document.querySelectorAll('.tab-item').forEach(el => {
    el.classList.toggle('active', el.dataset.id === id);
  });

  // Load new content
  const tab = tabs.find(t => t.id === id);
  if (tab && editor) {
    editor.setValue(tab.content);
    editor.focus();
  }
}

function closeTab(id) {
  const index = tabs.findIndex(t => t.id === id);
  if (index === -1) return;

  // Don't close last tab
  if (tabs.length === 1) {
    showToast('⚠ Não é possível fechar a última aba');
    return;
  }

  tabs.splice(index, 1);

  // Remove DOM element
  const el = tabsList.querySelector(`[data-id="${id}"]`);
  if (el) {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-8px)';
    el.style.transition = 'opacity 0.15s, transform 0.15s';
    setTimeout(() => el.remove(), 150);
  }

  // Switch to another tab
  if (activeTabId === id) {
    const nextTab = tabs[Math.min(index, tabs.length - 1)];
    if (nextTab) setTimeout(() => switchTab(nextTab.id), 10);
  }
}

function startRename(el, tab) {
  const nameSpan = el.querySelector('.tab-name');
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'tab-name-input';
  input.value = tab.name;
  input.maxLength = 32;

  nameSpan.replaceWith(input);
  input.focus();
  input.select();

  function finishRename() {
    const newName = input.value.trim() || tab.name;
    tab.name = newName;
    const span = document.createElement('span');
    span.className = 'tab-name';
    span.title = newName;
    span.textContent = newName;
    input.replaceWith(span);
  }

  input.addEventListener('blur', finishRename);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
    if (e.key === 'Escape') { input.value = tab.name; input.blur(); }
    e.stopPropagation();
  });
}

/* ═══════════════════════════════════════════
   TOOLBAR ACTIONS
═══════════════════════════════════════════ */
function executeScript() {
  const code = editor?.getValue() || '';
  if (!code.trim()) {
    showToast('⚠ Editor vazio');
    return;
  }
  // Animation feedback on button
  btnExecute.style.transform = 'scale(0.94)';
  setTimeout(() => btnExecute.style.transform = '', 150);
  showToast('▶ Script enviado para execução');
  // Aqui você conecta à sua API/executor
}

function clearEditor() {
  if (editor) {
    editor.setValue('');
    editor.focus();
    showToast('✓ Editor limpo');
  }
}

function copyCode() {
  const code = editor?.getValue() || '';
  if (!code.trim()) { showToast('⚠ Nada para copiar'); return; }
  navigator.clipboard.writeText(code).then(() => {
    showToast('✓ Código copiado!');
  }).catch(() => {
    showToast('✗ Falha ao copiar');
  });
}

btnExecute.addEventListener('click', executeScript);
btnClear.addEventListener('click', clearEditor);
btnCopy.addEventListener('click', copyCode);
btnAttach.addEventListener('click', () => {
  statusDot.classList.toggle('connected');
  const connected = statusDot.classList.contains('connected');
  statusDot.title = connected ? 'Conectado' : 'Desconectado';
  showToast(connected ? '✓ Attach realizado' : '✗ Desconectado');
});

/* ═══════════════════════════════════════════
   PANEL NAVIGATION
═══════════════════════════════════════════ */
sbIcons.forEach(icon => {
  icon.addEventListener('click', () => {
    const panelId = `panel-${icon.dataset.panel}`;

    sbIcons.forEach(i => i.classList.remove('active'));
    icon.classList.add('active');

    panels.forEach(p => {
      p.classList.remove('active', 'entering');
    });

    const target = document.getElementById(panelId);
    if (target) {
      target.classList.add('active', 'entering');
      // Refresh editor when switching back
      if (icon.dataset.panel === 'editor' && editor) {
        setTimeout(() => editor.refresh(), 50);
      }
    }
  });
});

/* ═══════════════════════════════════════════
   SCRIPTHUB RELOAD
═══════════════════════════════════════════ */
shReload.addEventListener('click', () => {
  scriptHubFrame.src = scriptHubFrame.src;
  shReload.style.transform = 'rotate(360deg)';
  shReload.style.transition = 'transform 0.4s ease';
  setTimeout(() => { shReload.style.transform = ''; shReload.style.transition = ''; }, 420);
});

/* ═══════════════════════════════════════════
   SETTINGS
═══════════════════════════════════════════ */
themeSelect.addEventListener('change', () => {
  // CodeMirror doesn't ship all themes in base CDN, so just show feedback
  showToast(`Tema "${themeSelect.value}" selecionado`);
});

fontSizeRange.addEventListener('input', () => {
  const size = fontSizeRange.value;
  fontSizeVal.textContent = `${size}px`;
  if (editor) {
    editor.getWrapperElement().style.fontSize = `${size}px`;
    editor.refresh();
  }
});

swatches.forEach(sw => {
  sw.addEventListener('click', () => {
    swatches.forEach(s => s.classList.remove('active'));
    sw.classList.add('active');
    const color = sw.dataset.color;
    document.documentElement.style.setProperty('--accent', color);
    // Adjust glow
    document.documentElement.style.setProperty('--accent-glow', `${color}2e`);
    showToast('✓ Cor de destaque alterada');
  });
});

toggleBrackets.addEventListener('change', () => {
  if (editor) {
    editor.setOption('autoCloseBrackets', toggleBrackets.checked);
    showToast(toggleBrackets.checked ? 'Auto-fechar: ligado' : 'Auto-fechar: desligado');
  }
});

toggleAnim.addEventListener('change', () => {
  if (!toggleAnim.checked) {
    document.documentElement.style.setProperty('--transition', 'none');
  } else {
    document.documentElement.style.setProperty('--transition', 'all 0.18s cubic-bezier(0.4,0,0.2,1)');
  }
  showToast(toggleAnim.checked ? 'Animações: ligadas' : 'Animações: desligadas');
});

/* ═══════════════════════════════════════════
   TOAST
═══════════════════════════════════════════ */
let toastTimer = null;
function showToast(msg, duration = 2200) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

/* ═══════════════════════════════════════════
   TAB BAR — ADD
═══════════════════════════════════════════ */
tabAddBtn.addEventListener('click', () => {
  createTab();
});

/* ═══════════════════════════════════════════
   TITLEBAR BUTTONS
═══════════════════════════════════════════ */
document.getElementById('btn-minimize')?.addEventListener('click', () => {
  if (window.chrome?.webview) {
    window.chrome.webview.postMessage({ action: 'minimize' });
  }
});
document.getElementById('btn-maximize')?.addEventListener('click', () => {
  if (window.chrome?.webview) {
    window.chrome.webview.postMessage({ action: 'maximize' });
  }
});
document.getElementById('btn-close')?.addEventListener('click', () => {
  if (window.chrome?.webview) {
    window.chrome.webview.postMessage({ action: 'close' });
  }
});

/* ═══════════════════════════════════════════
   INIT
═══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initEditor();
  createTab('Script 1', editor.getValue());
  // Replace default tab content properly after first tab
  editor.on('change', () => {
    const current = tabs.find(t => t.id === activeTabId);
    if (current) current.content = editor.getValue();
  });
});