import { type Profile, type platforms } from '../models.ts';

export interface PlatformSyncResult {
  platform: (typeof platforms)[number];
  username: string;
  solved: number;
  rating: number | null;
  detail: string;
  source: string;
  syncedAt: string;
  lastAttempt: string;
  latencyMs: number;
  isDegraded?: boolean;
}

export interface IPlatformProvider {
  readonly platform: (typeof platforms)[number];
  sync(username: string, cached?: Profile | null): Promise<PlatformSyncResult>;
}

const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

/**
 * Executes an HTTP fetch with jittered exponential backoff and timeout.
 */
export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retries = 2,
  baseDelayMs = 600
): Promise<{ data: any; latencyMs: number }> {
  let attempt = 0;
  const start = performance.now();

  while (attempt <= retries) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...DEFAULT_HEADERS,
          ...(options.headers || {}),
        },
        signal: AbortSignal.timeout(12000),
      });

      if (!response.ok) {
        if (response.status === 429 && attempt < retries) {
          // Rate-limited; back off with jitter
          const jitter = Math.random() * 300;
          await new Promise((r) => setTimeout(r, baseDelayMs * Math.pow(2, attempt) + jitter));
          attempt++;
          continue;
        }
        throw new Error(`Platform responded with status ${response.status}: ${response.statusText}`);
      }

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

      const latencyMs = Math.round(performance.now() - start);
      return { data, latencyMs };
    } catch (err: any) {
      if (attempt >= retries) {
        throw err;
      }
      const jitter = Math.random() * 200;
      await new Promise((r) => setTimeout(r, baseDelayMs * Math.pow(2, attempt) + jitter));
      attempt++;
    }
  }

  throw new Error('Platform request failed after maximum retries');
}

/**
 * LeetCode Connector using GraphQL API
 */
export class LeetCodeProvider implements IPlatformProvider {
  readonly platform = 'LeetCode' as const;

  async sync(username: string, cached?: Profile | null): Promise<PlatformSyncResult> {
    const now = new Date().toISOString();
    try {
      const { data, latencyMs } = await fetchWithRetry('https://leetcode.com/graphql/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Referer: 'https://leetcode.com',
        },
        body: JSON.stringify({
          query: `query getUserProfile($username: String!) {
            matchedUser(username: $username) {
              username
              profile { ranking realName }
              submitStatsGlobal {
                acSubmissionNum { difficulty count }
              }
            }
            userContestRanking(username: $username) {
              rating
              globalRanking
              totalParticipants
              topPercentage
            }
          }`,
          variables: { username },
        }),
      });

      if (!data?.data?.matchedUser) {
        throw new Error(`LeetCode profile "${username}" not found or stats are private.`);
      }

      const counts = data.data.matchedUser.submitStatsGlobal?.acSubmissionNum || [];
      const solved = counts.find((r: any) => r.difficulty === 'All')?.count ?? 0;
      const easy = counts.find((r: any) => r.difficulty === 'Easy')?.count ?? 0;
      const medium = counts.find((r: any) => r.difficulty === 'Medium')?.count ?? 0;
      const hard = counts.find((r: any) => r.difficulty === 'Hard')?.count ?? 0;
      const contest = data.data.userContestRanking;
      const rating = contest?.rating ? Math.round(contest.rating) : null;
      const topP = contest?.topPercentage ? ` (Top ${contest.topPercentage.toFixed(1)}%)` : '';

      return {
        platform: 'LeetCode',
        username,
        solved,
        rating,
        source: 'LeetCode GraphQL API',
        syncedAt: now,
        lastAttempt: now,
        latencyMs,
        detail: `${easy} Easy · ${medium} Med · ${hard} Hard · Contest Rating ${rating ?? 'Unrated'}${topP}`,
      };
    } catch (err: any) {
      if (cached && typeof cached.solved === 'number') {
        return {
          platform: 'LeetCode',
          username,
          solved: cached.solved,
          rating: cached.rating ?? null,
          source: cached.source || 'LeetCode GraphQL API (Cached)',
          syncedAt: cached.syncedAt || now,
          lastAttempt: now,
          latencyMs: 0,
          isDegraded: true,
          detail: `${cached.detail || 'Cached statistics'} [Degraded: ${err.message}]`,
        };
      }
      throw err;
    }
  }
}

/**
 * Codeforces Connector using Official REST API
 */
export class CodeforcesProvider implements IPlatformProvider {
  readonly platform = 'Codeforces' as const;

  async sync(username: string, cached?: Profile | null): Promise<PlatformSyncResult> {
    const now = new Date().toISOString();
    try {
      const { data: info, latencyMs: infoLatency } = await fetchWithRetry(
        `https://codeforces.com/api/user.info?handles=${encodeURIComponent(username)}`
      );

      if (info.status !== 'OK' || !info.result?.[0]) {
        throw new Error(`Codeforces handle "${username}" not found.`);
      }

      const user = info.result[0];

      // Codeforces rate limit guideline: max 1 req/sec
      await new Promise((resolve) => setTimeout(resolve, 800));

      const { data: submissions, latencyMs: subLatency } = await fetchWithRetry(
        `https://codeforces.com/api/user.status?handle=${encodeURIComponent(username)}&from=1&count=2000`
      );

      let solved = 0;
      if (submissions.status === 'OK' && Array.isArray(submissions.result)) {
        solved = new Set(
          submissions.result
            .filter((s: any) => s.verdict === 'OK')
            .map((s: any) => `${s.problem.contestId || 'gym'}:${s.problem.index}:${s.problem.name}`)
        ).size;
      }

      const rank = user.rank ? user.rank.charAt(0).toUpperCase() + user.rank.slice(1) : 'Unrated';
      const peak = user.maxRating ?? user.rating ?? '—';

      return {
        platform: 'Codeforces',
        username,
        solved,
        rating: user.rating ?? null,
        source: 'Codeforces REST API',
        syncedAt: now,
        lastAttempt: now,
        latencyMs: infoLatency + subLatency,
        detail: `${rank} (Peak: ${peak}) · ${solved} unique accepted problems`,
      };
    } catch (err: any) {
      if (cached && typeof cached.solved === 'number') {
        return {
          platform: 'Codeforces',
          username,
          solved: cached.solved,
          rating: cached.rating ?? null,
          source: cached.source || 'Codeforces REST API (Cached)',
          syncedAt: cached.syncedAt || now,
          lastAttempt: now,
          latencyMs: 0,
          isDegraded: true,
          detail: `${cached.detail || 'Cached statistics'} [Degraded: ${err.message}]`,
        };
      }
      throw err;
    }
  }
}

/**
 * CodeChef Connector using Live Profile Scraping with Resilient Fallback
 */
export class CodeChefProvider implements IPlatformProvider {
  readonly platform = 'CodeChef' as const;

  async sync(username: string, cached?: Profile | null): Promise<PlatformSyncResult> {
    const now = new Date().toISOString();
    try {
      const { data: html, latencyMs } = await fetchWithRetry(
        `https://www.codechef.com/users/${encodeURIComponent(username)}`
      );

      if (typeof html !== 'string') {
        throw new Error(`CodeChef profile returned unexpected data format.`);
      }

      const ratingMatch = html.match(/class="rating-number"[^>]*>\s*(\d+)/i) || html.match(/"rating":"(\d+)"/);
      const rating = ratingMatch ? parseInt(ratingMatch[1], 10) : null;
      const solvedMatch =
        html.match(/Total Problems Solved:\s*(\d+)/i) || html.match(/Problems Solved:\s*(\d+)/i);
      const solved = solvedMatch ? parseInt(solvedMatch[1], 10) : (cached?.solved ?? 0);
      const peakMatch = html.match(/\(Highest Rating\s*(\d+)\)/i);
      const peak = peakMatch ? peakMatch[1] : rating ? String(rating) : '—';

      return {
        platform: 'CodeChef',
        username,
        solved,
        rating,
        source: 'CodeChef Live Parser',
        syncedAt: now,
        lastAttempt: now,
        latencyMs,
        detail: `Rating ${rating ?? '—'} (Peak: ${peak}) · ${solved} problems solved`,
      };
    } catch (err: any) {
      if (cached && typeof cached.solved === 'number') {
        return {
          platform: 'CodeChef',
          username,
          solved: cached.solved,
          rating: cached.rating ?? null,
          source: cached.source || 'CodeChef Live Parser (Cached)',
          syncedAt: cached.syncedAt || now,
          lastAttempt: now,
          latencyMs: 0,
          isDegraded: true,
          detail: `${cached.detail || 'Cached statistics'} [Degraded: ${err.message}]`,
        };
      }
      throw err;
    }
  }
}

/**
 * HackerRank Connector using Public REST Badges API
 */
export class HackerRankProvider implements IPlatformProvider {
  readonly platform = 'HackerRank' as const;

  async sync(username: string, cached?: Profile | null): Promise<PlatformSyncResult> {
    const now = new Date().toISOString();
    try {
      const { data: jsonResp, latencyMs } = await fetchWithRetry(
        `https://www.hackerrank.com/rest/hackers/${encodeURIComponent(username)}/badges`
      );

      const badges = jsonResp?.models || [];
      const solved = badges.reduce((sum: number, b: any) => sum + (b.solved || 0), 0);
      const starsSummary = badges
        .filter((b: any) => b.stars > 0)
        .map((b: any) => `${b.stars}★ ${b.badge_name}`)
        .join(', ');

      return {
        platform: 'HackerRank',
        username,
        solved,
        rating: null,
        source: 'HackerRank Badges API',
        syncedAt: now,
        lastAttempt: now,
        latencyMs,
        detail: `${solved} challenges solved · ${starsSummary || 'Active profile'}`,
      };
    } catch (err: any) {
      if (cached && typeof cached.solved === 'number') {
        return {
          platform: 'HackerRank',
          username,
          solved: cached.solved,
          rating: cached.rating ?? null,
          source: cached.source || 'HackerRank Badges API (Cached)',
          syncedAt: cached.syncedAt || now,
          lastAttempt: now,
          latencyMs: 0,
          isDegraded: true,
          detail: `${cached.detail || 'Cached statistics'} [Degraded: ${err.message}]`,
        };
      }
      throw err;
    }
  }
}

/**
 * Provider Registry and Orchestration
 */
export const providerRegistry: Record<string, IPlatformProvider> = {
  LeetCode: new LeetCodeProvider(),
  Codeforces: new CodeforcesProvider(),
  CodeChef: new CodeChefProvider(),
  HackerRank: new HackerRankProvider(),
};

export function getPlatformProvider(platform: string): IPlatformProvider {
  const provider = providerRegistry[platform];
  if (!provider) {
    throw new Error(`Unsupported platform provider: "${platform}"`);
  }
  return provider;
}

export interface BatchSyncOutcome {
  results: PlatformSyncResult[];
  errors: Array<{ platform: string; error: string }>;
  durationMs: number;
}

/**
 * Synchronizes multiple platform profiles with staggered execution
 * to avoid IP rate-limits on third-party competitive programming sites.
 */
export async function syncBatchProfiles(
  profiles: Array<{ platform: (typeof platforms)[number]; username: string }>,
  cachedProfiles: Profile[] = []
): Promise<BatchSyncOutcome> {
  const start = performance.now();
  const results: PlatformSyncResult[] = [];
  const errors: Array<{ platform: string; error: string }> = [];

  for (let i = 0; i < profiles.length; i++) {
    const item = profiles[i];
    const cached = cachedProfiles.find((p) => p.platform === item.platform) || null;

    try {
      const provider = getPlatformProvider(item.platform);
      const res = await provider.sync(item.username, cached);
      results.push(res);
    } catch (err: any) {
      errors.push({ platform: item.platform, error: err.message || 'Sync failed' });
    }

    // Stagger subsequent provider calls by 300ms
    if (i < profiles.length - 1) {
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  const durationMs = Math.round(performance.now() - start);
  return { results, errors, durationMs };
}
