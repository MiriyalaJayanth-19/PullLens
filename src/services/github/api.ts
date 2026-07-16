import type { PRMetadata, PRFile, PRCommit, PRReview, PRContext } from '@/types';
import { estimateTokens } from '@/utils/token-estimator';

const GITHUB_API = 'https://api.github.com';

interface FetchOptions {
  pat?: string;
  maxDiffLines?: number;
}

function buildHeaders(pat?: string): HeadersInit {
  const headers: HeadersInit = {
    Accept: 'application/vnd.github.v3+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (pat) {
    headers['Authorization'] = `Bearer ${pat}`;
  }
  return headers;
}

async function ghFetch<T>(path: string, pat?: string): Promise<T> {
  const url = `${GITHUB_API}${path}`;
  const response = await fetch(url, { headers: buildHeaders(pat) });

  if (response.status === 403) {
    const remaining = response.headers.get('X-RateLimit-Remaining');
    if (remaining === '0') {
      const reset = response.headers.get('X-RateLimit-Reset');
      const resetDate = reset ? new Date(parseInt(reset) * 1000).toLocaleTimeString() : 'soon';
      throw new Error(`GitHub API rate limit exceeded. Resets at ${resetDate}.`);
    }
    throw new Error('GitHub API access forbidden. You may need a Personal Access Token for private repositories.');
  }

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText} for ${path}`);
  }

  return response.json();
}

async function ghFetchPaged<T>(path: string, pat?: string): Promise<T[]> {
  const results: T[] = [];
  let page = 1;
  const perPage = 100;

  while (true) {
    const separator = path.includes('?') ? '&' : '?';
    const url = `${path}${separator}per_page=${perPage}&page=${page}`;
    const data = await ghFetch<T[]>(url, pat);
    results.push(...data);
    if (data.length < perPage) break;
    page++;
    if (page > 10) break; // Safety: max 1000 items
  }

  return results;
}

// ─── Fetch PR Metadata ────────────────────────────────────────────────────────

export async function fetchPRMetadata(
  owner: string,
  repo: string,
  number: number,
  pat?: string
): Promise<PRMetadata> {
  const data = await ghFetch<any>(`/repos/${owner}/${repo}/pulls/${number}`, pat);

  return {
    number: data.number,
    title: data.title,
    body: data.body ?? '',
    state: data.state,
    isDraft: data.draft ?? false,
    headSha: data.head.sha,
    baseBranch: data.base.ref,
    headBranch: data.head.ref,
    author: data.user.login,
    authorAvatar: data.user.avatar_url,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    additions: data.additions,
    deletions: data.deletions,
    changedFiles: data.changed_files,
    labels: (data.labels ?? []).map((l: any) => l.name),
    reviewers: (data.requested_reviewers ?? []).map((r: any) => r.login),
    assignees: (data.assignees ?? []).map((a: any) => a.login),
    mergeStatus: data.mergeable_state ?? 'unknown',
    htmlUrl: data.html_url,
    repoOwner: owner,
    repoName: repo,
  };
}

// ─── Fetch PR Files ───────────────────────────────────────────────────────────

export async function fetchPRFiles(
  owner: string,
  repo: string,
  number: number,
  options: FetchOptions = {}
): Promise<PRFile[]> {
  const data = await ghFetchPaged<any>(`/repos/${owner}/${repo}/pulls/${number}/files`, options.pat);

  return data.map((f: any) => {
    const filename: string = f.filename;
    const parts = filename.split('/');
    const extension = parts[parts.length - 1].includes('.')
      ? '.' + parts[parts.length - 1].split('.').pop()
      : '';
    const directory = parts.length > 1 ? parts.slice(0, -1).join('/') : '/';

    // Truncate large patches
    let patch = f.patch as string | undefined;
    if (patch && options.maxDiffLines) {
      const lines = patch.split('\n');
      if (lines.length > options.maxDiffLines) {
        patch = lines.slice(0, options.maxDiffLines).join('\n') + `\n[... ${lines.length - options.maxDiffLines} more lines truncated ...]`;
      }
    }

    return {
      filename,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
      changes: f.changes,
      patch,
      previousFilename: f.previous_filename,
      blobUrl: f.blob_url,
      extension,
      directory,
      // Will be enriched by analysis engine
      category: 'unknown' as const,
      riskLevel: 'low' as const,
      riskReasons: [],
      reviewPriority: 999,
      isViewed: false,
    };
  });
}

// ─── Fetch PR Commits ─────────────────────────────────────────────────────────

export async function fetchPRCommits(
  owner: string,
  repo: string,
  number: number,
  pat?: string
): Promise<PRCommit[]> {
  const data = await ghFetchPaged<any>(`/repos/${owner}/${repo}/pulls/${number}/commits`, pat);

  return data.map((c: any) => ({
    sha: c.sha.slice(0, 7),
    message: c.commit.message.split('\n')[0], // First line only
    author: c.commit.author?.name ?? c.author?.login ?? 'Unknown',
    date: c.commit.author?.date ?? '',
  }));
}

// ─── Fetch PR Reviews ─────────────────────────────────────────────────────────

export async function fetchPRReviews(
  owner: string,
  repo: string,
  number: number,
  pat?: string
): Promise<PRReview[]> {
  const data = await ghFetchPaged<any>(`/repos/${owner}/${repo}/pulls/${number}/reviews`, pat);

  return data.map((r: any) => ({
    author: r.user.login,
    state: r.state,
    submittedAt: r.submitted_at,
    body: r.body ?? '',
  }));
}

// ─── Collect Full PR Context ──────────────────────────────────────────────────

export async function collectPRContext(
  owner: string,
  repo: string,
  number: number,
  options: FetchOptions = {}
): Promise<PRContext> {
  const [metadata, files, commits, reviews] = await Promise.all([
    fetchPRMetadata(owner, repo, number, options.pat),
    fetchPRFiles(owner, repo, number, options),
    fetchPRCommits(owner, repo, number, options.pat),
    fetchPRReviews(owner, repo, number, options.pat),
  ]);

  // Estimate token usage
  const contextText = JSON.stringify({ metadata, files, commits, reviews });
  const tokenEstimate = estimateTokens(contextText);

  return {
    metadata,
    files,
    commits,
    reviews,
    collectedAt: Date.now(),
    tokenEstimate,
  };
}
