/**
 * GitHub PR Diff DOM Navigator
 *
 * Locates and scrolls to a specific file's diff on GitHub's PR "Files changed" view,
 * and handles switching from the Conversation tab to the Files tab when needed.
 */

export function isOnPRFilesTab(): boolean {
  return /\/pull\/\d+\/(files|changes)\b/.test(window.location.pathname);
}

export function openPRFilesTab(): void {
  const tabLink =
    document.querySelector<HTMLAnchorElement>('a[data-tab-item="files_tab"]') ??
    document.querySelector<HTMLAnchorElement>('.tabnav-tabs a[href*="/files"]') ??
    document.querySelector<HTMLAnchorElement>('nav[aria-label="Pull request tabs"] a[href*="/files"]');

  if (tabLink) {
    tabLink.click();
    return;
  }

  // Fallback: navigate directly to /files
  const match = window.location.pathname.match(/^(\/[^/]+\/[^/]+\/pull\/\d+)/);
  if (match) {
    window.location.assign(`${match[1]}/files`);
  }
}

function findFileElement(filename: string): HTMLElement | null {
  const escaped = CSS.escape(filename);

  const directMatch =
    document.querySelector<HTMLElement>(`.file[data-path="${escaped}"]`) ??
    document.querySelector<HTMLElement>(`.file-header[data-path="${escaped}"]`) ??
    document.querySelector<HTMLElement>(`[data-path="${escaped}"]`) ??
    document.querySelector<HTMLElement>(`[data-tagsearch-path="${escaped}"]`);

  if (directMatch) {
    return directMatch.closest<HTMLElement>('.file, [id^="diff-"]') ?? directMatch;
  }

  // Fallback: match link text/title inside the files diff container
  const filesRoot = document.querySelector('#files, [data-hpc]') ?? document.body;
  const links = filesRoot.querySelectorAll<HTMLAnchorElement>('a[title], a.Link--primary');
  for (const link of links) {
    if (link.title === filename || link.textContent?.trim() === filename) {
      return link.closest<HTMLElement>('.file, [id^="diff-"], [data-tagsearch-path]') ?? link;
    }
  }

  return null;
}

function pulseHighlight(el: HTMLElement): void {
  const prevBoxShadow = el.style.boxShadow;
  const prevTransition = el.style.transition;

  el.style.transition = 'box-shadow 0.25s ease';
  el.style.boxShadow = '0 0 0 2px #6366f1, 0 0 20px rgba(99, 102, 241, 0.35)';

  window.setTimeout(() => {
    el.style.boxShadow = prevBoxShadow;
    window.setTimeout(() => {
      el.style.transition = prevTransition;
    }, 300);
  }, 1800);
}

export function scrollToPRFile(filename: string): { found: boolean; onFilesTab: boolean } {
  const onFilesTab = isOnPRFilesTab();
  if (!onFilesTab) {
    return { found: false, onFilesTab: false };
  }

  const target = findFileElement(filename);
  if (!target) {
    return { found: false, onFilesTab: true };
  }

  // Expand collapsed diff if GitHub collapsed it
  const expandBtn = target.querySelector<HTMLButtonElement>('button[aria-expanded="false"].js-details-target');
  if (expandBtn) {
    expandBtn.click();
  }

  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  pulseHighlight(target);

  return { found: true, onFilesTab: true };
}

