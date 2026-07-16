/**
 * Detects GitHub's current color mode (light/dark/auto)
 * by reading the data-color-mode attribute on <html>.
 */
export type GHColorMode = 'light' | 'dark';

export function detectGitHubTheme(): GHColorMode {
  const html = document.documentElement;
  const mode = html.getAttribute('data-color-mode');
  const darkTheme = html.getAttribute('data-dark-theme');
  const lightTheme = html.getAttribute('data-light-theme');

  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';

  // Auto: check system preference
  if (mode === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  // Fallback: read computed background
  const bg = window.getComputedStyle(document.body).backgroundColor;
  if (bg) {
    const match = bg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (match) {
      const brightness = (parseInt(match[1]) * 299 + parseInt(match[2]) * 587 + parseInt(match[3]) * 114) / 1000;
      return brightness < 128 ? 'dark' : 'light';
    }
  }

  return 'light';
}

export function observeThemeChanges(callback: (theme: GHColorMode) => void): MutationObserver {
  const observer = new MutationObserver(() => {
    callback(detectGitHubTheme());
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-color-mode', 'data-dark-theme', 'data-light-theme'],
  });
  return observer;
}
