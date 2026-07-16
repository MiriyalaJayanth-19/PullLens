/**
 * Extracts GitHub PR info from the current URL.
 * Handles: https://github.com/:owner/:repo/pull/:number
 */
export interface GitHubPRInfo {
  owner: string;
  repo: string;
  number: number;
  fullKey: string;
}

export function parsePRUrl(url: string): GitHubPRInfo | null {
  const match = url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
  if (!match) return null;
  const [, owner, repo, numberStr] = match;
  return {
    owner,
    repo,
    number: parseInt(numberStr, 10),
    fullKey: `${owner}/${repo}/pull/${numberStr}`,
  };
}

export function isGitHubPRPage(url: string): boolean {
  return /github\.com\/[^/]+\/[^/]+\/pull\/\d+/.test(url);
}
