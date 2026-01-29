import React, { useMemo, useState, useEffect, useRef } from 'react';
import { SandboxChange } from '../../store';
import { Play, RefreshCw, Maximize2, Minimize2, AlertTriangle, Monitor } from 'lucide-react';
import clsx from 'clsx';

interface PreviewPanelProps {
  change: SandboxChange;
  /** All changes in the sandbox (for resolving multi-file dependencies) */
  allChanges: SandboxChange[];
}

type PreviewType = 'html' | 'css' | 'javascript' | 'python' | 'markdown' | 'image' | 'svg' | 'json' | 'none';

/**
 * Detect what type of preview to render based on file extension
 */
function detectPreviewType(path: string): PreviewType {
  const ext = path.split('.').pop()?.toLowerCase() || '';

  switch (ext) {
    case 'html':
    case 'htm':
      return 'html';
    case 'css':
    case 'scss':
    case 'sass':
      return 'css';
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'ts':
    case 'tsx':
      // TypeScript needs transpilation - show as non-previewable
      return 'none';
    case 'py':
      return 'python';
    case 'md':
    case 'markdown':
      return 'markdown';
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'webp':
      return 'image';
    case 'svg':
      return 'svg';
    case 'json':
      return 'json';
    default:
      return 'none';
  }
}

/**
 * Find related files for multi-file previews (CSS/JS for HTML)
 */
function findRelatedFiles(
  mainChange: SandboxChange,
  allChanges: SandboxChange[]
): { css: SandboxChange[]; js: SandboxChange[] } {
  const css = allChanges.filter((c) => {
    if (c.id === mainChange.id) return false;
    const type = detectPreviewType(c.path);
    return type === 'css' && c.content;
  });

  const js = allChanges.filter((c) => {
    if (c.id === mainChange.id) return false;
    const type = detectPreviewType(c.path);
    return type === 'javascript' && c.content;
  });

  return { css, js };
}

/**
 * Build a complete HTML document for preview
 */
function buildPreviewHtml(
  change: SandboxChange,
  allChanges: SandboxChange[]
): string {
  const previewType = detectPreviewType(change.path);
  const { css, js } = findRelatedFiles(change, allChanges);

  // Collect all CSS
  const cssContent = css.map((c) => c.content).join('\n\n');

  // Collect all JS (simple inline for now)
  const jsContent = js.map((c) => c.content).join('\n\n');

  if (previewType === 'html') {
    // For HTML files, inject CSS/JS if they're not already linked
    let html = change.content || '';

    // If it's a full document, inject before </head> or </body>
    if (html.includes('<head>') || html.includes('<body>')) {
      // Inject CSS before </head> or at start of body
      if (cssContent) {
        const styleTag = `<style>\n${cssContent}\n</style>`;
        if (html.includes('</head>')) {
          html = html.replace('</head>', `${styleTag}\n</head>`);
        } else if (html.includes('<body>')) {
          html = html.replace('<body>', `<body>\n${styleTag}`);
        } else {
          html = styleTag + html;
        }
      }

      // Inject JS before </body> or at end
      if (jsContent) {
        const scriptTag = `<script>\n${jsContent}\n</script>`;
        if (html.includes('</body>')) {
          html = html.replace('</body>', `${scriptTag}\n</body>`);
        } else {
          html = html + scriptTag;
        }
      }

      return html;
    }

    // If it's a fragment, wrap in a document
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      margin: 0;
      padding: 16px;
      background: white;
      color: #333;
    }
    ${cssContent}
  </style>
</head>
<body>
  ${html}
  ${jsContent ? `<script>\n${jsContent}\n</script>` : ''}
</body>
</html>`;
  }

  if (previewType === 'css') {
    // Show CSS preview with sample elements
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    ${change.content || ''}
  </style>
</head>
<body>
  <div class="preview-container">
    <h1>CSS Preview</h1>
    <p>This is a sample paragraph to preview typography styles.</p>
    <button>Sample Button</button>
    <div class="card">
      <h2>Sample Card</h2>
      <p>Card content with some text to show styling.</p>
    </div>
    <ul>
      <li>List item one</li>
      <li>List item two</li>
      <li>List item three</li>
    </ul>
  </div>
</body>
</html>`;
  }

  if (previewType === 'javascript') {
    // Enhanced JS preview with canvas, DOM, and console support
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      margin: 0;
      padding: 0;
      background: #1a1a1a;
      color: #e0e0e0;
      height: 100vh;
      display: flex;
      flex-direction: column;
    }
    #app {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    #canvas-container {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #000;
      min-height: 200px;
    }
    #canvas {
      background: white;
      cursor: crosshair;
    }
    #ui-container {
      padding: 16px;
      background: #252526;
      border-bottom: 1px solid #333;
    }
    #console-container {
      max-height: 150px;
      overflow-y: auto;
      background: #0d0d0d;
      border-top: 1px solid #333;
      font-family: 'Monaco', 'Menlo', monospace;
      font-size: 12px;
      padding: 8px 12px;
    }
    .console-line { margin: 2px 0; }
    .console-line.log { color: #e0e0e0; }
    .console-line.error { color: #ff6b6b; }
    .console-line.warn { color: #ffd93d; }
    .console-line.info { color: #60a5fa; }
    /* Common UI elements */
    button {
      padding: 8px 16px;
      border: none;
      border-radius: 6px;
      background: #3b82f6;
      color: white;
      cursor: pointer;
      font-size: 13px;
      margin-right: 8px;
    }
    button:hover { background: #2563eb; }
    input, select {
      padding: 8px 12px;
      border: 1px solid #444;
      border-radius: 6px;
      background: #333;
      color: white;
      font-size: 13px;
      margin-right: 8px;
    }
    label {
      color: #888;
      font-size: 12px;
      margin-right: 8px;
    }
    .toolbar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .color-btn {
      width: 24px;
      height: 24px;
      border-radius: 4px;
      border: 2px solid transparent;
      cursor: pointer;
      padding: 0;
    }
    .color-btn.active { border-color: white; }
  </style>
</head>
<body>
  <div id="app">
    <div id="ui-container" style="display: none;"></div>
    <div id="canvas-container">
      <canvas id="canvas" width="500" height="400"></canvas>
    </div>
    <div id="console-container"></div>
  </div>

  <script>
    // Canvas setup
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    const uiContainer = document.getElementById('ui-container');
    const consoleEl = document.getElementById('console-container');

    // Console capture
    function log(msg, type = 'log') {
      const line = document.createElement('div');
      line.className = 'console-line ' + type;
      line.textContent = typeof msg === 'object' ? JSON.stringify(msg, null, 2) : String(msg);
      consoleEl.appendChild(line);
      consoleEl.scrollTop = consoleEl.scrollHeight;
    }

    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;
    console.log = (...args) => { args.forEach(a => log(a, 'log')); originalLog.apply(console, args); };
    console.error = (...args) => { args.forEach(a => log(a, 'error')); originalError.apply(console, args); };
    console.warn = (...args) => { args.forEach(a => log(a, 'warn')); originalWarn.apply(console, args); };

    // Mouse state
    const mouse = { x: 0, y: 0, down: false, button: 0 };
    canvas.addEventListener('mousedown', (e) => {
      mouse.down = true;
      mouse.button = e.button;
      mouse.x = e.offsetX;
      mouse.y = e.offsetY;
      canvas.dispatchEvent(new CustomEvent('draw', { detail: { type: 'start', ...mouse } }));
    });
    canvas.addEventListener('mousemove', (e) => {
      mouse.x = e.offsetX;
      mouse.y = e.offsetY;
      if (mouse.down) {
        canvas.dispatchEvent(new CustomEvent('draw', { detail: { type: 'move', ...mouse } }));
      }
    });
    canvas.addEventListener('mouseup', (e) => {
      mouse.down = false;
      canvas.dispatchEvent(new CustomEvent('draw', { detail: { type: 'end', ...mouse } }));
    });
    canvas.addEventListener('mouseleave', () => { mouse.down = false; });

    // Keyboard state
    const keys = {};
    document.addEventListener('keydown', (e) => {
      keys[e.key] = true;
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
    });
    document.addEventListener('keyup', (e) => { keys[e.key] = false; });

    // Helper to show UI
    function showUI() { uiContainer.style.display = 'block'; }
    function addButton(label, onClick) {
      showUI();
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.onclick = onClick;
      uiContainer.appendChild(btn);
      return btn;
    }
    function addColorPicker(colors, onChange) {
      showUI();
      const toolbar = document.createElement('div');
      toolbar.className = 'toolbar';
      colors.forEach((c, i) => {
        const btn = document.createElement('button');
        btn.className = 'color-btn' + (i === 0 ? ' active' : '');
        btn.style.background = c;
        btn.onclick = () => {
          toolbar.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          onChange(c);
        };
        toolbar.appendChild(btn);
      });
      uiContainer.appendChild(toolbar);
    }
    function addSlider(label, min, max, value, onChange) {
      showUI();
      const container = document.createElement('div');
      container.style.display = 'inline-flex';
      container.style.alignItems = 'center';
      container.style.marginRight = '16px';
      const lbl = document.createElement('label');
      lbl.textContent = label + ': ';
      const input = document.createElement('input');
      input.type = 'range';
      input.min = min;
      input.max = max;
      input.value = value;
      input.oninput = () => onChange(parseInt(input.value));
      container.appendChild(lbl);
      container.appendChild(input);
      uiContainer.appendChild(container);
    }

    // Animation loop helper
    let animationId = null;
    function startLoop(fn) {
      function tick() {
        fn();
        animationId = requestAnimationFrame(tick);
      }
      tick();
    }
    function stopLoop() {
      if (animationId) cancelAnimationFrame(animationId);
    }

    // Run user code
    try {
      ${change.content || ''}
    } catch (e) {
      console.error('Error: ' + e.message);
    }
  </script>
</body>
</html>`;
  }

  if (previewType === 'svg') {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: repeating-conic-gradient(#808080 0% 25%, transparent 0% 50%) 50% / 20px 20px;
    }
    svg { max-width: 100%; max-height: 100vh; }
  </style>
</head>
<body>
  ${change.content || ''}
</body>
</html>`;
  }

  if (previewType === 'markdown') {
    // Simple markdown rendering (basic support)
    let md = change.content || '';
    // Headers
    md = md.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    md = md.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    md = md.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    // Bold/italic
    md = md.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    md = md.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // Code blocks
    md = md.replace(/```[\s\S]*?```/g, (match) => {
      const code = match.slice(3, -3).replace(/^\w+\n/, '');
      return `<pre><code>${code}</code></pre>`;
    });
    // Inline code
    md = md.replace(/`(.+?)`/g, '<code>$1</code>');
    // Line breaks
    md = md.replace(/\n\n/g, '</p><p>');
    md = `<p>${md}</p>`;

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 24px;
      background: white;
      color: #333;
      line-height: 1.6;
    }
    h1, h2, h3 { margin-top: 24px; margin-bottom: 16px; }
    pre { background: #f5f5f5; padding: 16px; border-radius: 8px; overflow-x: auto; }
    code { background: #f5f5f5; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
    pre code { background: none; padding: 0; }
  </style>
</head>
<body>
  ${md}
</body>
</html>`;
  }

  if (previewType === 'json') {
    let formatted = '';
    try {
      formatted = JSON.stringify(JSON.parse(change.content || '{}'), null, 2);
    } catch {
      formatted = change.content || '';
    }

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: 'Monaco', 'Menlo', monospace;
      font-size: 13px;
      background: #1a1a1a;
      color: #e0e0e0;
      margin: 0;
      padding: 16px;
    }
    pre { margin: 0; white-space: pre-wrap; }
  </style>
</head>
<body>
  <pre>${formatted.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
</body>
</html>`;
  }

  if (previewType === 'python') {
    // Build Python preview with Pyodide
    const pythonCode = change.content || '';
    // Escape for embedding in JavaScript template literal
    const escapedCode = pythonCode
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/\$/g, '\\$')
      .replace(/'/g, "\\'");

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      margin: 0;
      padding: 0;
      background: #0d0d0d;
      color: #e0e0e0;
      height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .header {
      padding: 12px 16px;
      background: #1a1a1a;
      border-bottom: 1px solid #333;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .header h3 {
      margin: 0;
      font-size: 13px;
      color: #888;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .status {
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 12px;
      background: #333;
    }
    .status.loading { background: #3b82f6; color: white; }
    .status.running { background: #22c55e; color: white; }
    .status.error { background: #ef4444; color: white; }
    .status.ready { background: #333; color: #888; }
    .main {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    /* Canvas for graphics/games */
    #canvas-container {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #000;
      min-height: 300px;
    }
    #game-canvas {
      background: #000;
      image-rendering: pixelated;
    }
    /* Console output */
    #console-container {
      max-height: 200px;
      overflow-y: auto;
      background: #0a0a0a;
      border-top: 1px solid #333;
      font-family: 'Monaco', 'Menlo', monospace;
      font-size: 12px;
      padding: 12px 16px;
    }
    .console-line { margin: 2px 0; }
    .console-line.stdout { color: #e0e0e0; }
    .console-line.stderr { color: #ff6b6b; }
    .console-line.info { color: #60a5fa; }
    /* Loading state */
    .loading-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: rgba(0,0,0,0.9);
      z-index: 10;
    }
    .spinner {
      width: 40px;
      height: 40px;
      border: 3px solid #333;
      border-top-color: #3b82f6;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .loading-text {
      margin-top: 16px;
      color: #888;
      font-size: 13px;
    }
    /* Controls */
    .controls {
      padding: 8px 16px;
      background: #1a1a1a;
      border-top: 1px solid #333;
      display: flex;
      gap: 8px;
    }
    .controls button {
      padding: 6px 16px;
      border: none;
      border-radius: 6px;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .controls button.primary {
      background: #22c55e;
      color: white;
    }
    .controls button.primary:hover {
      background: #16a34a;
    }
    .controls button.secondary {
      background: #333;
      color: #e0e0e0;
    }
    .controls button.secondary:hover {
      background: #444;
    }
    .controls button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .instructions {
      flex: 1;
      text-align: right;
      font-size: 11px;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="header">
    <h3>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
      </svg>
      Python Preview
    </h3>
    <span id="status" class="status loading">Loading Pyodide...</span>
  </div>

  <div class="main" style="position: relative;">
    <div id="loading" class="loading-overlay">
      <div class="spinner"></div>
      <div class="loading-text">Loading Python runtime...</div>
    </div>

    <div id="canvas-container">
      <canvas id="game-canvas" width="400" height="400"></canvas>
    </div>

    <div id="console-container"></div>
  </div>

  <div class="controls">
    <button id="run-btn" class="primary" disabled>Run</button>
    <button id="stop-btn" class="secondary" disabled>Stop</button>
    <div class="instructions">Use arrow keys to control games</div>
  </div>

  <script src="https://cdn.jsdelivr.net/pyodide/v0.24.1/full/pyodide.js"></script>
  <script>
    const consoleEl = document.getElementById('console-container');
    const statusEl = document.getElementById('status');
    const loadingEl = document.getElementById('loading');
    const runBtn = document.getElementById('run-btn');
    const stopBtn = document.getElementById('stop-btn');
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');

    let pyodide = null;
    let isRunning = false;
    let animationId = null;

    function log(msg, type = 'stdout') {
      const line = document.createElement('div');
      line.className = 'console-line ' + type;
      line.textContent = msg;
      consoleEl.appendChild(line);
      consoleEl.scrollTop = consoleEl.scrollHeight;
    }

    function setStatus(text, type) {
      statusEl.textContent = text;
      statusEl.className = 'status ' + type;
    }

    // Keyboard state for games
    const keys = {};
    document.addEventListener('keydown', (e) => {
      keys[e.key] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
    });
    document.addEventListener('keyup', (e) => {
      keys[e.key] = false;
    });

    async function initPyodide() {
      try {
        pyodide = await loadPyodide();

        // Set up Python environment with canvas access and game loop support
        pyodide.runPython(\`
import sys
from js import document, window, console, setTimeout, clearTimeout

# Game state
_game_running = False
_game_timeout_id = None
_update_fn = None
_target_fps = 60

# Simple canvas drawing API
class Canvas:
    def __init__(self):
        self._canvas = document.getElementById('game-canvas')
        self._ctx = self._canvas.getContext('2d')
        self.width = int(self._canvas.width)
        self.height = int(self._canvas.height)

    def clear(self, color='black'):
        self._ctx.fillStyle = color
        self._ctx.fillRect(0, 0, self.width, self.height)

    def draw_rect(self, x, y, w, h, color='white'):
        self._ctx.fillStyle = color
        self._ctx.fillRect(int(x), int(y), int(w), int(h))

    def draw_circle(self, x, y, r, color='white'):
        self._ctx.beginPath()
        self._ctx.arc(int(x), int(y), int(r), 0, 6.283)
        self._ctx.fillStyle = color
        self._ctx.fill()

    def draw_text(self, text, x, y, color='white', size=16):
        self._ctx.fillStyle = color
        self._ctx.font = str(int(size)) + 'px monospace'
        self._ctx.fillText(str(text), int(x), int(y))

    def draw_line(self, x1, y1, x2, y2, color='white', width=1):
        self._ctx.strokeStyle = color
        self._ctx.lineWidth = width
        self._ctx.beginPath()
        self._ctx.moveTo(int(x1), int(y1))
        self._ctx.lineTo(int(x2), int(y2))
        self._ctx.stroke()

canvas = Canvas()

# Keyboard input
def is_key_pressed(key):
    from js import keys
    return bool(keys.get(key, False))

def get_keys():
    from js import keys
    return {k: bool(v) for k, v in keys.items() if v}

# Game loop support
def _game_tick():
    global _game_running, _game_timeout_id, _update_fn
    if not _game_running or _update_fn is None:
        return
    try:
        _update_fn()
    except Exception as e:
        console.log('[stderr] Game error: ' + str(e))
        stop_game()
        return
    _game_timeout_id = setTimeout(_game_tick, int(1000 / _target_fps))

def run_game(update_function, fps=60):
    """Start a game loop that calls update_function at the specified FPS"""
    global _game_running, _update_fn, _target_fps
    _game_running = True
    _update_fn = update_function
    _target_fps = fps
    console.log('[info] Game started at ' + str(fps) + ' FPS')
    _game_tick()

def stop_game():
    """Stop the game loop"""
    global _game_running, _game_timeout_id
    _game_running = False
    if _game_timeout_id:
        clearTimeout(_game_timeout_id)
        _game_timeout_id = None
    console.log('[info] Game stopped')

def is_game_running():
    return _game_running

# Print redirect
class ConsoleWriter:
    def __init__(self, stream_type):
        self.stream_type = stream_type
    def write(self, text):
        if text.strip():
            console.log('[' + self.stream_type + '] ' + text.rstrip())
    def flush(self):
        pass

sys.stdout = ConsoleWriter('stdout')
sys.stderr = ConsoleWriter('stderr')

# Random helper
import random
\`);

        // Expose keys to Python
        window.keys = keys;

        loadingEl.style.display = 'none';
        setStatus('Ready', 'ready');
        runBtn.disabled = false;
        log('Python runtime ready. Click "Run" to execute.', 'info');

      } catch (err) {
        setStatus('Failed to load', 'error');
        log('Failed to load Pyodide: ' + err.message, 'stderr');
        loadingEl.querySelector('.loading-text').textContent = 'Failed to load Python runtime';
      }
    }

    async function runCode() {
      if (!pyodide || isRunning) return;

      isRunning = true;
      runBtn.disabled = true;
      stopBtn.disabled = false;
      setStatus('Running', 'running');
      consoleEl.innerHTML = '';
      log('Executing Python code...', 'info');

      const code = \`${escapedCode}\`;

      try {
        await pyodide.runPythonAsync(code);
        log('Execution completed.', 'info');
      } catch (err) {
        log('Error: ' + err.message, 'stderr');
      }

      isRunning = false;
      runBtn.disabled = false;
      stopBtn.disabled = true;
      setStatus('Ready', 'ready');
    }

    function stopCode() {
      if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }
      // Stop Python game loop if running
      if (pyodide) {
        try {
          pyodide.runPython('stop_game()');
        } catch (e) {
          // Ignore if stop_game not defined
        }
      }
      isRunning = false;
      runBtn.disabled = false;
      stopBtn.disabled = true;
      setStatus('Stopped', 'ready');
      log('Execution stopped.', 'info');
    }

    runBtn.addEventListener('click', runCode);
    stopBtn.addEventListener('click', stopCode);

    // Intercept console.log for Python output
    const originalLog = console.log;
    console.log = (...args) => {
      const msg = args.join(' ');
      if (msg.startsWith('[stdout]')) {
        log(msg.replace('[stdout] ', ''), 'stdout');
      } else if (msg.startsWith('[stderr]')) {
        log(msg.replace('[stderr] ', ''), 'stderr');
      }
      originalLog.apply(console, args);
    };

    initPyodide();
  </script>
</body>
</html>`;
  }

  return '';
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({ change, allChanges }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const previewType = detectPreviewType(change.path);
  const canPreview = previewType !== 'none' && previewType !== 'image' && change.content;

  const previewHtml = useMemo(() => {
    if (!canPreview) return '';
    try {
      return buildPreviewHtml(change, allChanges);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build preview');
      return '';
    }
  }, [change, allChanges, canPreview, refreshKey]);

  // Reset error on change
  useEffect(() => {
    setError(null);
  }, [change.id]);

  if (!canPreview) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8">
        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
          <Monitor size={32} className="text-white/30" />
        </div>
        <h3 className="text-lg font-medium text-white/80 mb-2">Preview Unavailable</h3>
        <p className="text-white/40 text-sm max-w-md">
          {previewType === 'image'
            ? 'Image preview is not yet supported for staged files.'
            : 'This file type cannot be previewed. View the code diff instead.'}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8">
        <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
          <AlertTriangle size={32} className="text-red-400" />
        </div>
        <h3 className="text-lg font-medium text-white/80 mb-2">Preview Error</h3>
        <p className="text-white/40 text-sm max-w-md">{error}</p>
        <button
          onClick={() => {
            setError(null);
            setRefreshKey((k) => k + 1);
          }}
          className="mt-4 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm text-white/80 transition flex items-center gap-2"
        >
          <RefreshCw size={14} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={clsx(
      'h-full flex flex-col',
      isFullscreen && 'fixed inset-0 z-[100] bg-[#1a1a1a]'
    )}>
      {/* Preview Toolbar */}
      <div className="h-10 px-3 flex items-center justify-between border-b border-white/10 bg-[#252526]/80 shrink-0">
        <div className="flex items-center gap-2">
          <Play size={14} className="text-green-400" />
          <span className="text-xs text-white/60">Live Preview</span>
          {previewType === 'javascript' && (
            <span className="text-[10px] px-1.5 py-0.5 bg-yellow-500/20 text-yellow-400 rounded">
              JS + Canvas
            </span>
          )}
          {previewType === 'python' && (
            <span className="text-[10px] px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded">
              Python + Canvas
            </span>
          )}
          {previewType === 'html' && (
            <span className="text-[10px] px-1.5 py-0.5 bg-orange-500/20 text-orange-400 rounded">
              Web Page
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setRefreshKey((k) => k + 1)}
            className="p-1.5 rounded hover:bg-white/10 transition text-white/50 hover:text-white"
            title="Refresh preview"
          >
            <RefreshCw size={14} />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded hover:bg-white/10 transition text-white/50 hover:text-white"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Preview Frame */}
      <div className="flex-1 bg-white relative">
        <iframe
          ref={iframeRef}
          key={refreshKey}
          srcDoc={previewHtml}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin"
          title="Preview"
        />
      </div>
    </div>
  );
};
