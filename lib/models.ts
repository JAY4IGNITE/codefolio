import { z } from 'zod';
export const platforms = ['LeetCode', 'CodeChef', 'Codeforces', 'HackerRank'] as const;
export const defaults = [
  { platform: 'LeetCode', username: 'krishna_0409' },
  { platform: 'CodeChef', username: 'jay4ignite' },
  { platform: 'Codeforces', username: 'jay4ignite' },
  { platform: 'HackerRank', username: 'jay4ignite' },
];
const date = z.string().refine(v => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v), 'Invalid date');
const safeUrl = z.string().max(2000).refine(v => !v || /^https:\/\//i.test(v), 'Use an https:// link');
export const problemSchema = z.object({ title: z.string().trim().min(1).max(200), platform: z.enum(platforms), topic: z.string().max(80), difficulty: z.enum(['Easy','Medium','Hard','Unrated']), url: safeUrl, due: date, completed: date });
export const noteSchema = z.object({ title: z.string().trim().min(1).max(200), body: z.string().max(100000), topic: z.string().max(80) });
export const templateLanguages = ['C++', 'Python', 'Java', 'JavaScript', 'TypeScript', 'C', 'Go', 'Pseudocode'] as const;
export const templateStatuses = ['To learn', 'Learning', 'Practicing', 'Confident'] as const;
export const templateSchema = z.object({
  title: z.string().trim().min(1, 'Give your template a title.').max(200),
  topic: z.string().trim().min(1, 'Add a DSA topic.').max(80),
  language: z.enum(templateLanguages),
  code: z.string().max(100000).refine(value => value.trim().length > 0, 'Add some template code.'),
  explanation: z.string().max(20000),
  timeComplexity: z.string().trim().max(100),
  spaceComplexity: z.string().trim().max(100),
  status: z.enum(templateStatuses),
  referenceUrl: safeUrl,
});
export type CodingTemplate = z.infer<typeof templateSchema>;
export const profileSchema = z.object({ platform: z.enum(platforms), username: z.string().trim().min(1).max(40).regex(/^[a-zA-Z0-9_.-]+$/), solved: z.number().int().min(0).max(1000000).nullable(), rating: z.number().min(0).max(100000).nullable() });
export type Problem = z.infer<typeof problemSchema>;
export type Note = z.infer<typeof noteSchema>;
export type Profile = z.infer<typeof profileSchema> & { syncedAt?: string; source?: string; detail?: string; lastAttempt?: string };
export type Entry<T = Record<string, unknown>> = { id: string; kind: string; data: T; updatedAt: string };
export type DocumentData = { name: string; size: number; type: string; key: string };
export function profileLink(platform: string, username: string) {
  const u = encodeURIComponent(username);
  return platform === 'LeetCode' ? `https://leetcode.com/u/${u}/` : platform === 'CodeChef' ? `https://www.codechef.com/users/${u}` : platform === 'Codeforces' ? `https://codeforces.com/profile/${u}` : `https://www.hackerrank.com/profile/${u}`;
}
