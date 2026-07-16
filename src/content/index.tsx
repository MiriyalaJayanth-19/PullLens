/**
 * Content Script Entry Point
 *
 * Injected into all github.com/*/pull/* pages.
 * - Detects PR URL
 * - Injects a draggable side panel host
 * - Observes GitHub SPA navigation for URL changes
 * - Mounts/unmounts React panel
 */
import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { parsePRUrl, isGitHubPRPage } from '@/utils/github-url';
import { detectGitHubTheme, observeThemeChanges } from '@/utils/theme-detector';
import { PanelRoot } from './PanelRoot';
import './content.css';

const PANEL_HOST_ID = 'pulllens-panel-host';
const PANEL_WIDTH = 420;
const PANEL_MIN_WIDTH = 320;
const PANEL_MAX_WIDTH = 700;

let root: Root | null = null;
let panelHost: HTMLElement | null = null;
let resizeHandle: HTMLElement | null = null;
let currentPRKey: string | null = null;
let themeObserver: MutationObserver | null = null;
let isVisible = false;

// ─── Panel Mount / Unmount ────────────────────────────────────────────────────

function createPanelHost(): HTMLElement {
  const host = document.createElement('div');
  host.id = PANEL_HOST_ID;
  host.style.cssText = `
    position: fixed;
    top: 0;
    right: 0;
    width: ${PANEL_WIDTH}px;
    height: 100vh;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    box-shadow: -4px 0 24px rgba(0,0,0,0.12);
    transition: width 0.2s ease;
  `;
  document.body.appendChild(host);
  return host;
}

function createResizeHandle(): HTMLElement {
  const handle = document.createElement('div');
  handle.style.cssText = `
    position: fixed;
    top: 0;
    right: ${PANEL_WIDTH}px;
    width: 6px;
    height: 100vh;
    z-index: 10000;
    cursor: col-resize;
    background: transparent;
    transition: background 0.2s;
  `;
  handle.addEventListener('mouseenter', () => {
    handle.style.background = 'rgba(99, 102, 241, 0.3)';
  });
  handle.addEventListener('mouseleave', () => {
    handle.style.background = 'transparent';
  });

  // Resize drag logic
  let isDragging = false;
  let startX = 0;
  let startWidth = PANEL_WIDTH;

  handle.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startWidth = panelHost ? panelHost.offsetWidth : PANEL_WIDTH;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging || !panelHost) return;
    const delta = startX - e.clientX;
    const newWidth = Math.max(PANEL_MIN_WIDTH, Math.min(PANEL_MAX_WIDTH, startWidth + delta));
    panelHost.style.width = `${newWidth}px`;
    handle.style.right = `${newWidth}px`;
  });

  window.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    }
  });

  document.body.appendChild(handle);
  return handle;
}

function mountPanel(prUrl: string) {
  const prInfo = parsePRUrl(prUrl);
  if (!prInfo) return;

  // Don't remount if same PR
  if (currentPRKey === prInfo.fullKey && root && panelHost) {
    return;
  }

  currentPRKey = prInfo.fullKey;

  // Create host if needed
  if (!panelHost) {
    panelHost = createPanelHost();
    resizeHandle = createResizeHandle();
    root = createRoot(panelHost);
  }

  const theme = detectGitHubTheme();

  root!.render(
    <React.StrictMode>
      <PanelRoot
        prInfo={prInfo}
        isDark={theme === 'dark'}
        onClose={hidePanel}
      />
    </React.StrictMode>
  );

  // Nudge GitHub's layout
  adjustGitHubLayout(true);
  isVisible = true;

  // Watch for theme changes
  if (themeObserver) themeObserver.disconnect();
  themeObserver = observeThemeChanges((newTheme) => {
    if (root && panelHost) {
      root.render(
        <React.StrictMode>
          <PanelRoot
            prInfo={prInfo}
            isDark={newTheme === 'dark'}
            onClose={hidePanel}
          />
        </React.StrictMode>
      );
    }
  });
}

function hidePanel() {
  if (panelHost) panelHost.style.display = 'none';
  if (resizeHandle) resizeHandle.style.display = 'none';
  adjustGitHubLayout(false);
  isVisible = false;
}

function showPanel() {
  if (panelHost) panelHost.style.display = 'flex';
  if (resizeHandle) resizeHandle.style.display = 'block';
  adjustGitHubLayout(true);
  isVisible = true;
}

function adjustGitHubLayout(active: boolean) {
  // Give GitHub's main container a right margin equal to panel width
  const main = document.querySelector<HTMLElement>('.application-main, [data-turbo-body], #js-repo-pjax-container') as HTMLElement | null;
  const panelWidth = panelHost ? panelHost.offsetWidth : PANEL_WIDTH;
  if (main) {
    main.style.transition = 'margin-right 0.2s ease';
    main.style.marginRight = active ? `${panelWidth}px` : '';
  }
}

// ─── SPA Navigation Observer ──────────────────────────────────────────────────

let lastUrl = window.location.href;

function handleUrlChange() {
  const url = window.location.href;
  if (url === lastUrl) return;
  lastUrl = url;

  if (isGitHubPRPage(url)) {
    if (!isVisible) showPanel();
    mountPanel(url);
  } else {
    hidePanel();
  }
}

// Intercept pushState/replaceState
const origPushState = history.pushState.bind(history);
const origReplaceState = history.replaceState.bind(history);

history.pushState = function (...args) {
  origPushState(...args);
  handleUrlChange();
};
history.replaceState = function (...args) {
  origReplaceState(...args);
  handleUrlChange();
};

window.addEventListener('popstate', handleUrlChange);

// MutationObserver for Turbo/pjax navigation
const navObserver = new MutationObserver(() => {
  handleUrlChange();
});
navObserver.observe(document.body, { childList: true, subtree: true });

// ─── Initial Mount ────────────────────────────────────────────────────────────

if (isGitHubPRPage(window.location.href)) {
  mountPanel(window.location.href);
}

// Toggle button for collapsed state (floating button when panel is hidden)
function createToggleButton() {
  const btn = document.createElement('button');
  btn.id = 'pulllens-toggle';
  btn.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10A10 10 0 0 1 2 12 10 10 0 0 1 12 2"/>
      <path d="M12 8v4l3 3"/>
    </svg>
  `;
  btn.title = 'Open PullLens';
  btn.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 9998;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    color: white;
    border: none;
    cursor: pointer;
    display: none;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 16px rgba(99, 102, 241, 0.4);
    transition: transform 0.2s, box-shadow 0.2s;
  `;
  btn.addEventListener('mouseenter', () => {
    btn.style.transform = 'scale(1.1)';
    btn.style.boxShadow = '0 6px 20px rgba(99, 102, 241, 0.5)';
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.transform = 'scale(1)';
    btn.style.boxShadow = '0 4px 16px rgba(99, 102, 241, 0.4)';
  });
  btn.addEventListener('click', () => {
    showPanel();
    btn.style.display = 'none';
  });
  document.body.appendChild(btn);

  // Show toggle when panel is hidden
  const origHide = hidePanel;
  (window as any).__pulllensHidePanel = () => {
    origHide();
    btn.style.display = 'flex';
  };

  return btn;
}

if (isGitHubPRPage(window.location.href)) {
  createToggleButton();
}
