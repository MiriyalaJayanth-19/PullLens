import type { FileCategory, PRFile, RiskLevel } from '@/types';

// ─── File Category Detection ──────────────────────────────────────────────────

const FRONTEND_EXTENSIONS = new Set([
  '.tsx', '.jsx', '.ts', '.js', '.vue', '.svelte', '.html', '.htm',
  '.css', '.scss', '.sass', '.less', '.styl',
]);

const FRONTEND_PATHS = [
  /^(src|app|pages|components|views|ui|client|frontend|web)\//i,
  /\/(components?|views?|pages?|layouts?|hooks?|contexts?|providers?)\//i,
  /\.(stories|spec|test)\.(tsx?|jsx?)$/i,
];

const BACKEND_EXTENSIONS = new Set([
  '.py', '.rb', '.go', '.java', '.kt', '.rs', '.php', '.cs', '.scala',
  '.clj', '.ex', '.exs', '.erl', '.hs',
]);

const BACKEND_PATHS = [
  /^(api|server|backend|service|services|handlers?|controllers?|routes?|middleware)\//i,
  /\/(api|server|backend|service|handler|controller|route|middleware|repository|repo)\//i,
];

const DB_PATHS = [
  /migrations?\//i,
  /schema\.(sql|prisma|rb)$/i,
  /\.(sql|prisma)$/i,
  /seeds?\//i,
  /(database|db)\//i,
  /alembic\//i,
  /flyway\//i,
];

const INFRA_PATHS = [
  /dockerfile/i,
  /docker-compose/i,
  /\.ya?ml$/i,
  /kubernetes\//i,
  /k8s\//i,
  /helm\//i,
  /terraform\//i,
  /\.tf$/i,
  /ansible\//i,
  /\.github\/workflows\//i,
  /\.circleci\//i,
  /jenkinsfile/i,
  /bitbucket-pipelines/i,
];

const CONFIG_PATHS = [
  /\.(env|config|cfg|conf|ini|toml)$/i,
  /^\.env/i,
  /webpack\.config\./i,
  /vite\.config\./i,
  /babel\.config\./i,
  /jest\.config\./i,
  /eslint/i,
  /prettier/i,
  /tsconfig/i,
  /package\.json$/i,
  /^\.github\//i,
];

const TEST_PATHS = [
  /\.(test|spec)\.(ts|tsx|js|jsx|py|rb|go|java)$/i,
  /(tests?|__tests?__|spec)\//i,
  /\.feature$/i,
  /cypress\//i,
  /playwright\//i,
];

const DOC_PATHS = [
  /\.md$/i,
  /\.mdx$/i,
  /docs?\//i,
  /readme/i,
  /changelog/i,
  /license/i,
  /contributing/i,
];

const SECURITY_PATHS = [
  /auth\//i,
  /authentication\//i,
  /authorization\//i,
  /oauth\//i,
  /jwt\//i,
  /crypto\//i,
  /encryption\//i,
  /secrets?\//i,
  /certificates?\//i,
  /ssl\//i,
  /tls\//i,
  /security\//i,
  /permission\//i,
  /rbac\//i,
];

const DEP_FILES = new Set([
  'package.json',
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'requirements.txt',
  'pyproject.toml',
  'Pipfile',
  'Pipfile.lock',
  'Gemfile',
  'Gemfile.lock',
  'go.mod',
  'go.sum',
  'Cargo.toml',
  'Cargo.lock',
  'composer.json',
  'composer.lock',
  'build.gradle',
  'pom.xml',
]);

export function categorizeFile(file: PRFile): FileCategory {
  const f = file.filename.toLowerCase();
  const base = f.split('/').pop() ?? f;

  // Exact match for dependency files
  if (DEP_FILES.has(base)) return 'dependencies';

  // Security paths (check before backend)
  if (SECURITY_PATHS.some(p => p.test(f))) return 'security';

  // Infrastructure
  if (INFRA_PATHS.some(p => p.test(f))) return 'infrastructure';

  // Database/migrations
  if (DB_PATHS.some(p => p.test(f))) return 'database';

  // Tests
  if (TEST_PATHS.some(p => p.test(f))) return 'tests';

  // Documentation
  if (DOC_PATHS.some(p => p.test(f))) return 'documentation';

  // Configuration
  if (CONFIG_PATHS.some(p => p.test(f))) return 'configuration';

  // Frontend
  if (FRONTEND_PATHS.some(p => p.test(f)) && FRONTEND_EXTENSIONS.has(file.extension)) {
    return 'frontend';
  }
  if (FRONTEND_EXTENSIONS.has(file.extension)) return 'frontend';

  // Backend
  if (BACKEND_PATHS.some(p => p.test(f)) || BACKEND_EXTENSIONS.has(file.extension)) {
    return 'backend';
  }

  return 'unknown';
}

// ─── Risk Detection ───────────────────────────────────────────────────────────

const HIGH_RISK_PATTERNS: Array<{ pattern: RegExp; reason: string; severity: RiskLevel }> = [
  // Auth & Security
  { pattern: /auth|authentication|authorization|oauth|jwt|token|session|cookie|password|credential|secret|key|cert|ssl|tls/i, reason: 'Authentication/security-sensitive code', severity: 'high' },
  { pattern: /rbac|permission|access.?control|role/i, reason: 'Access control modification', severity: 'high' },

  // Payment
  { pattern: /payment|billing|stripe|paypal|braintree|checkout|invoice|subscription|charge/i, reason: 'Payment processing code', severity: 'critical' },

  // Database migrations
  { pattern: /migration|migrate|schema|alter.?table|drop.?table|create.?table/i, reason: 'Database schema change', severity: 'critical' },

  // Environment/config
  { pattern: /\.env|config|secret|credential/i, reason: 'Configuration/secrets file', severity: 'high' },

  // Infrastructure
  { pattern: /dockerfile|docker-compose|kubernetes|k8s|helm|terraform|ansible/i, reason: 'Infrastructure definition change', severity: 'high' },

  // CI/CD
  { pattern: /\.github\/workflows|\.circleci|jenkinsfile|bitbucket-pipelines|\.gitlab-ci/i, reason: 'CI/CD pipeline modification', severity: 'high' },

  // API contracts
  { pattern: /openapi|swagger|api.*schema|graphql.*schema|proto/i, reason: 'API contract change', severity: 'high' },

  // Dependency lock files
  { pattern: /package-lock\.json|yarn\.lock|pipfile\.lock|gemfile\.lock|go\.sum|cargo\.lock/i, reason: 'Dependency lock file update', severity: 'medium' },
];

export function detectFileRisk(file: PRFile): { level: RiskLevel; reasons: string[] } {
  const f = file.filename.toLowerCase();
  const reasons: string[] = [];
  let maxSeverity: RiskLevel = 'low';

  const severityOrder: RiskLevel[] = ['low', 'medium', 'high', 'critical'];

  for (const { pattern, reason, severity } of HIGH_RISK_PATTERNS) {
    if (pattern.test(f) || (file.patch && pattern.test(file.patch))) {
      reasons.push(reason);
      if (severityOrder.indexOf(severity) > severityOrder.indexOf(maxSeverity)) {
        maxSeverity = severity;
      }
    }
  }

  // Large changes are inherently riskier
  if (file.changes > 300) {
    reasons.push('Large change set (>300 lines)');
    if (maxSeverity === 'low') maxSeverity = 'medium';
  }

  return { level: maxSeverity, reasons };
}

// ─── Review Order ─────────────────────────────────────────────────────────────

const CATEGORY_ORDER: Record<FileCategory, number> = {
  security: 1,
  database: 2,
  infrastructure: 3,
  backend: 4,
  configuration: 5,
  frontend: 6,
  dependencies: 7,
  tests: 8,
  documentation: 9,
  unknown: 10,
};

const RISK_ORDER: Record<RiskLevel, number> = {
  critical: 1,
  high: 2,
  medium: 3,
  low: 4,
};

export function computeReviewOrder(files: PRFile[]): PRFile[] {
  return [...files].sort((a, b) => {
    // Primary: risk level
    const riskDiff = RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel];
    if (riskDiff !== 0) return riskDiff;

    // Secondary: category
    const catDiff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
    if (catDiff !== 0) return catDiff;

    // Tertiary: change size (larger first)
    return b.changes - a.changes;
  });
}

export function enrichFiles(files: PRFile[]): PRFile[] {
  const enriched = files.map(file => {
    const { level, reasons } = detectFileRisk(file);
    const category = categorizeFile(file);
    return { ...file, riskLevel: level, riskReasons: reasons, category };
  });

  const ordered = computeReviewOrder(enriched);
  return ordered.map((file, index) => ({ ...file, reviewPriority: index + 1 }));
}
