import type {
  PRFile,
  RiskLevel,
  StorybookPlan,
  StorybookStep,
  StoryRole,
} from '@/types';

// ─── Role & Layer Classification ──────────────────────────────────────────────

const ROLE_ORDER: Record<StoryRole, number> = {
  schema: 0,
  security: 1,
  config: 2,
  contract: 3,
  core: 4,
  integration: 5,
  ui: 6,
  test: 7,
  docs: 8,
};

const RISK_ORDER: Record<RiskLevel, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const ROLE_LABELS: Record<StoryRole, string> = {
  schema: 'Schema & Data',
  security: 'Security & Auth',
  config: 'Config & Deps',
  contract: 'Types & Contracts',
  core: 'Core Logic',
  integration: 'API & Wiring',
  ui: 'UI & Views',
  test: 'Tests',
  docs: 'Docs',
};

export function classifyStoryRole(file: PRFile): StoryRole {
  const f = file.filename.toLowerCase();

  if (file.category === 'database') return 'schema';
  if (file.category === 'security') return 'security';
  if (file.category === 'tests') return 'test';
  if (file.category === 'documentation') return 'docs';
  if (file.category === 'configuration' || file.category === 'dependencies' || file.category === 'infrastructure') {
    return 'config';
  }

  // Contracts, types, schemas, interfaces
  if (
    /(^|\/)(types?|interfaces?|contracts?|schemas?|models?|dto)(\/|\.|$)/i.test(f) ||
    /\.(d\.ts|proto|graphql|gql)$/i.test(f) ||
    /openapi|swagger/i.test(f)
  ) {
    return 'contract';
  }

  // API / integration / controllers / routes / background / content entrypoints
  if (
    /(^|\/)(routes?|controllers?|handlers?|api|endpoints?|middleware|webhooks?|workers?|background)(\/|\.|$)/i.test(f)
  ) {
    return 'integration';
  }

  // UI components, pages, styles
  if (
    file.category === 'frontend' &&
    (/(^|\/)(components?|pages?|views?|layouts?|ui|popup|styles?|app)(\/|\.|$)/i.test(f) ||
      /\.(tsx|jsx|vue|svelte|css|scss|html)$/i.test(f))
  ) {
    return 'ui';
  }

  if (file.category === 'backend') return 'core';
  if (file.category === 'frontend') return 'core';

  return 'core';
}

// ─── Dependency Graph Extraction ──────────────────────────────────────────────

const RESOLVE_EXTENSIONS = [
  '',
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.py',
  '.go',
  '.rs',
  '.css',
  '.scss',
  '/index.ts',
  '/index.tsx',
  '/index.js',
  '/index.jsx',
];

function normalizePosix(parts: string[]): string {
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return stack.join('/');
}

function extractImportSpecifiers(patch: string): string[] {
  const specifiers = new Set<string>();
  const lines = patch.split('\n');

  for (const rawLine of lines) {
    // Skip removed lines; focus on current/added code
    if (rawLine.startsWith('-') && !rawLine.startsWith('---')) continue;
    const line = rawLine.startsWith('+') ? rawLine.slice(1) : rawLine;

    // ES / TS static imports & re-exports: import ... from 'x', export ... from 'x'
    const esMatches = line.matchAll(/(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g);
    for (const m of esMatches) {
      if (m[1]) specifiers.add(m[1]);
    }

    // CommonJS require('x') or dynamic import('x')
    const reqMatches = line.matchAll(/(?:require|import)\s*\(\s*['"]([^'"]+)['"]\s*\)/g);
    for (const m of reqMatches) {
      if (m[1]) specifiers.add(m[1]);
    }

    // Python relative imports: from .foo import bar / from ..pkg import baz
    const pyMatch = line.match(/^\s*from\s+(\.+[a-zA-Z0-9_.]*)\s+import\b/);
    if (pyMatch?.[1]) {
      const dots = pyMatch[1].match(/^\.+/)?.[0].length ?? 1;
      const rest = pyMatch[1].slice(dots).replace(/\./g, '/');
      const prefix = dots === 1 ? './' : '../'.repeat(dots - 1);
      specifiers.add(`${prefix}${rest}`);
    }
  }

  return Array.from(specifiers);
}

function resolveSpecifier(
  fromFile: string,
  specifier: string,
  fileSet: Set<string>
): string | null {
  let candidateBase: string | null = null;

  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    const dir = fromFile.includes('/') ? fromFile.slice(0, fromFile.lastIndexOf('/')) : '';
    candidateBase = normalizePosix([...dir.split('/'), ...specifier.split('/')]);
  } else if (specifier.startsWith('@/')) {
    candidateBase = normalizePosix(['src', ...specifier.slice(2).split('/')]);
  } else if (specifier.startsWith('~/')) {
    candidateBase = normalizePosix(['src', ...specifier.slice(2).split('/')]);
  } else {
    return null;
  }

  // Strip .js/.jsx/.mjs if TS source uses ESM-style .js imports
  const stripped = candidateBase.replace(/\.(mjs|cjs|jsx?)$/, '');
  const bases = stripped !== candidateBase ? [candidateBase, stripped] : [candidateBase];

  for (const base of bases) {
    for (const ext of RESOLVE_EXTENSIONS) {
      const candidate = `${base}${ext}`;
      if (candidate !== fromFile && fileSet.has(candidate)) {
        return candidate;
      }
    }
  }

  return null;
}

export interface DependencyGraph {
  dependsOn: Record<string, string[]>;
  usedBy: Record<string, string[]>;
}

export function buildDependencyGraph(files: PRFile[]): DependencyGraph {
  const fileSet = new Set(files.map(f => f.filename));
  const dependsOnMap = new Map<string, Set<string>>();
  const usedByMap = new Map<string, Set<string>>();

  for (const f of files) {
    dependsOnMap.set(f.filename, new Set());
    usedByMap.set(f.filename, new Set());
  }

  for (const file of files) {
    if (!file.patch) continue;
    const specifiers = extractImportSpecifiers(file.patch);
    for (const spec of specifiers) {
      const target = resolveSpecifier(file.filename, spec, fileSet);
      if (target) {
        dependsOnMap.get(file.filename)!.add(target);
        usedByMap.get(target)!.add(file.filename);
      }
    }
  }

  const dependsOn: Record<string, string[]> = {};
  const usedBy: Record<string, string[]> = {};
  for (const f of files) {
    dependsOn[f.filename] = Array.from(dependsOnMap.get(f.filename) ?? []);
    usedBy[f.filename] = Array.from(usedByMap.get(f.filename) ?? []);
  }

  return { dependsOn, usedBy };
}

// ─── Topological Reading Order ────────────────────────────────────────────────

export function computeTopologicalReadingOrder(
  files: PRFile[],
  graph: DependencyGraph
): PRFile[] {
  const remaining = new Map<string, PRFile>();
  const inDegree = new Map<string, number>();

  for (const f of files) {
    remaining.set(f.filename, f);
    inDegree.set(f.filename, (graph.dependsOn[f.filename] ?? []).length);
  }

  const compareFiles = (a: PRFile, b: PRFile): number => {
    const roleDiff = ROLE_ORDER[classifyStoryRole(a)] - ROLE_ORDER[classifyStoryRole(b)];
    if (roleDiff !== 0) return roleDiff;

    const riskDiff = RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel];
    if (riskDiff !== 0) return riskDiff;

    return a.filename.localeCompare(b.filename);
  };

  const ordered: PRFile[] = [];

  while (remaining.size > 0) {
    const ready = Array.from(remaining.values()).filter(
      f => (inDegree.get(f.filename) ?? 0) === 0
    );

    let next: PRFile;
    if (ready.length > 0) {
      ready.sort(compareFiles);
      next = ready[0];
    } else {
      // Cycle fallback: pick lowest (inDegree, layer, risk)
      const all = Array.from(remaining.values()).sort((a, b) => {
        const degDiff = (inDegree.get(a.filename) ?? 0) - (inDegree.get(b.filename) ?? 0);
        if (degDiff !== 0) return degDiff;
        return compareFiles(a, b);
      });
      next = all[0];
    }

    ordered.push(next);
    remaining.delete(next.filename);

    for (const dependent of graph.usedBy[next.filename] ?? []) {
      if (remaining.has(dependent)) {
        inDegree.set(dependent, Math.max(0, (inDegree.get(dependent) ?? 1) - 1));
      }
    }
  }

  return ordered;
}

// ─── Fallback & Merge Helpers ─────────────────────────────────────────────────

function buildDefaultNarrative(file: PRFile, role: StoryRole, dependsOn: string[], usedBy: string[]): string {
  const baseName = file.filename.split('/').pop() ?? file.filename;
  const action =
    file.status === 'added'
      ? 'Introduces'
      : file.status === 'removed'
      ? 'Removes'
      : file.status === 'renamed'
      ? 'Renames'
      : 'Updates';

  const parts: string[] = [
    `${action} \`${baseName}\` (${ROLE_LABELS[role].toLowerCase()}, +${file.additions}/-${file.deletions} lines).`,
  ];

  if (dependsOn.length > 0) {
    const deps = dependsOn.slice(0, 2).map(d => d.split('/').pop()).join(', ');
    parts.push(`Builds directly on ${deps}.`);
  }
  if (usedBy.length > 0) {
    const consumers = usedBy.slice(0, 2).map(u => u.split('/').pop()).join(', ');
    parts.push(`Consumed downstream by ${consumers}.`);
  }
  if (file.riskReasons.length > 0) {
    parts.push(`Flagged for: ${file.riskReasons[0].toLowerCase()}.`);
  }

  return parts.join(' ');
}

function buildDefaultFocusHint(file: PRFile, role: StoryRole): string {
  if (file.riskReasons.length > 0) {
    return `Verify ${file.riskReasons[0].toLowerCase()} and edge-case handling.`;
  }
  switch (role) {
    case 'schema':
      return 'Check migration reversibility, indexes, and backward compatibility.';
    case 'security':
      return 'Verify auth checks, token/session handling, and least-privilege boundaries.';
    case 'contract':
      return 'Confirm type definitions and API shapes match all callers.';
    case 'config':
      return 'Check new dependencies, environment variables, and default values.';
    case 'integration':
      return 'Trace request validation, error responses, and side effects.';
    case 'ui':
      return 'Check state updates, loading/error states, and user interactions.';
    case 'test':
      return 'Verify assertions cover both happy paths and failure branches.';
    case 'docs':
      return 'Confirm documentation matches the implemented behavior.';
    default:
      return 'Review core logic changes, error handling, and assumptions.';
  }
}

export function buildFallbackStorybook(files: PRFile[], prTitle?: string): StorybookPlan {
  if (files.length === 0) {
    return {
      narrativeArc: 'No changed files to walk through in this pull request.',
      steps: [],
    };
  }

  const graph = buildDependencyGraph(files);
  const ordered = computeTopologicalReadingOrder(files, graph);

  const steps: StorybookStep[] = ordered.map((file, index) => {
    const role = classifyStoryRole(file);
    const dependsOn = graph.dependsOn[file.filename] ?? [];
    const usedBy = graph.usedBy[file.filename] ?? [];

    return {
      stepNumber: index + 1,
      filename: file.filename,
      role,
      chapterTitle: `${ROLE_LABELS[role]}: ${file.filename.split('/').pop() ?? file.filename}`,
      narrative: buildDefaultNarrative(file, role, dependsOn, usedBy),
      focusHint: buildDefaultFocusHint(file, role),
      dependsOn,
      usedBy,
    };
  });

  const uniqueRoles = Array.from(new Set(steps.map(s => ROLE_LABELS[s.role])));
  const flowSummary = uniqueRoles.slice(0, 4).join(' → ');

  return {
    narrativeArc: prTitle
      ? `Guided walkthrough for "${prTitle}" ordered from foundational changes to surface consumers (${flowSummary}).`
      : `Guided walkthrough ordered from foundational changes to surface consumers (${flowSummary}).`,
    steps,
  };
}

export interface AIStorybookInput {
  narrativeArc?: string;
  steps?: Array<{
    filename: string;
    role?: string;
    chapterTitle?: string;
    narrative?: string;
    focusHint?: string;
  }>;
}

const VALID_ROLES = new Set<StoryRole>([
  'schema',
  'security',
  'config',
  'contract',
  'core',
  'integration',
  'ui',
  'test',
  'docs',
]);

export function mergeAIStorybook(
  aiStorybook: AIStorybookInput | undefined,
  files: PRFile[],
  prTitle?: string
): StorybookPlan {
  const fallback = buildFallbackStorybook(files, prTitle);
  if (!aiStorybook?.steps || aiStorybook.steps.length === 0) {
    return fallback;
  }

  const fallbackByFile = new Map(fallback.steps.map(s => [s.filename, s]));
  const seen = new Set<string>();
  const mergedSteps: StorybookStep[] = [];

  for (const aiStep of aiStorybook.steps) {
    if (!aiStep.filename || seen.has(aiStep.filename)) continue;
    const base = fallbackByFile.get(aiStep.filename);
    if (!base) continue;

    seen.add(aiStep.filename);
    const role = aiStep.role && VALID_ROLES.has(aiStep.role as StoryRole)
      ? (aiStep.role as StoryRole)
      : base.role;

    mergedSteps.push({
      stepNumber: mergedSteps.length + 1,
      filename: base.filename,
      role,
      chapterTitle: aiStep.chapterTitle?.trim() || base.chapterTitle,
      narrative: aiStep.narrative?.trim() || base.narrative,
      focusHint: aiStep.focusHint?.trim() || base.focusHint,
      dependsOn: base.dependsOn,
      usedBy: base.usedBy,
    });
  }

  // Append any files the AI omitted in their topological order
  for (const base of fallback.steps) {
    if (!seen.has(base.filename)) {
      mergedSteps.push({
        ...base,
        stepNumber: mergedSteps.length + 1,
      });
    }
  }

  return {
    narrativeArc: aiStorybook.narrativeArc?.trim() || fallback.narrativeArc,
    steps: mergedSteps,
  };
}

