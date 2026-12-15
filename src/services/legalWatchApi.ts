import type { RuleStatus } from '../data/fiscalRulesCatalog';
import { getApiBaseUrl } from '../lib/api/apiConfig';
import type { EntityType } from '../types/company';
import { apiFetch } from './session';

export interface BossCategory {
  id: string;
  label: string;
  path: string;
  url: string;
}

export type CrawlMode = 'targeted' | 'deep';

export interface ExistingRuleHint {
  id: string;
  title: string;
  sourceUrl?: string;
}

export interface BossExtractedRule {
  id: string;
  title: string;
  lawName?: string;
  lawReferences: string[];
  categoryId: string;
  categoryLabel: string;
  status: RuleStatus;
  description: string;
  entityTypes: EntityType[];
  activityTypes: string[];
  sourceLabel: string;
  sourceUrl: string;
  validUntil?: string;
  reviewStatus: 'pending' | 'approved' | 'rejected';
  matchType?: 'new' | 'enrichment';
  matchedRuleTitle?: string;
  contentHash: string;
  crawledAt: string;
}

export interface CrawlJobStatus {
  state: 'idle' | 'running' | 'completed' | 'stopped' | 'error';
  mode?: CrawlMode;
  configured?: boolean;
  selectedCategories: string[];
  currentCategory: string | null;
  currentUrl: string | null;
  pagesVisited: number;
  pagesSkippedUnchanged: number;
  rulesDetected: number;
  maxPages: number;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
}

export interface LegalWatchRulesResponse {
  rules: BossExtractedRule[];
  approved: BossExtractedRule[];
  pending: BossExtractedRule[];
  rejectedCount: number;
  lastCrawlAt: string | null;
  storageBackend: 'nextcloud' | 'local';
  status: CrawlJobStatus;
}

export const FALLBACK_BOSS_CATEGORIES: BossCategory[] = [
  {
    id: 'cgi-is-dividendes',
    label: 'CGI · IS, Dividendes & Holdings',
    path: '/codes/texte_lc/LEGITEXT000006069577/',
    url: 'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006069577/',
  },
  {
    id: 'cgi-tva-facturation',
    label: 'CGI · TVA & Facturation électronique',
    path: '/codes/texte_lc/LEGITEXT000006069577/',
    url: 'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006069577/',
  },
  {
    id: 'css-cotisations-dirigeant',
    label: 'Sécurité sociale · Dirigeants & Avantages',
    path: '/codes/texte_lc/LEGITEXT000006073189/',
    url: 'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006073189/',
  },
  {
    id: 'css-exonerations',
    label: 'Sécurité sociale · Exonérations & Allègements',
    path: '/codes/texte_lc/LEGITEXT000006073189/',
    url: 'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006073189/',
  },
  {
    id: 'travail-epargne-teletravail',
    label: 'Code du travail · Télétravail & Épargne salariale',
    path: '/codes/texte_lc/LEGITEXT000006072050/',
    url: 'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006072050/',
  },
  {
    id: 'commerce-sas-conventions',
    label: 'Code de commerce · SAS, Conventions & Trésorerie',
    path: '/codes/texte_lc/LEGITEXT000005634379/',
    url: 'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000005634379/',
  },
];

const CACHE_KEY = 'nexus_boss_rules_cache_v1';

export function loadCachedBossRules(): {
  approved: BossExtractedRule[];
  pending: BossExtractedRule[];
  lastCrawlAt: string | null;
} {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return { approved: [], pending: [], lastCrawlAt: null };
    const parsed = JSON.parse(raw) as Partial<{
      approved: BossExtractedRule[];
      pending: BossExtractedRule[];
      lastCrawlAt: string | null;
    }>;
    return {
      approved: Array.isArray(parsed.approved) ? parsed.approved : [],
      pending: Array.isArray(parsed.pending) ? parsed.pending : [],
      lastCrawlAt: parsed.lastCrawlAt ?? null,
    };
  } catch {
    return { approved: [], pending: [], lastCrawlAt: null };
  }
}

export function saveCachedBossRules(data: { approved: BossExtractedRule[]; pending: BossExtractedRule[]; lastCrawlAt: string | null }): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const res = await apiFetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers as Record<string, string> | undefined) },
  });
  if (!res.ok) {
    throw new Error(`Erreur API (${res.status}) sur ${baseUrl}${path}`);
  }
  return (await res.json()) as T;
}

export const legalWatchApi = {
  getCategories(): Promise<BossCategory[]> {
    return requestJson<BossCategory[]>('/legal-watch/categories');
  },

  getRules(): Promise<LegalWatchRulesResponse> {
    return requestJson<LegalWatchRulesResponse>('/legal-watch/rules');
  },

  getStatus(): Promise<CrawlJobStatus> {
    return requestJson<CrawlJobStatus>('/legal-watch/status');
  },

  startCrawl(categoryIds: string[], maxPages: number, mode: CrawlMode = 'targeted', existingRules: ExistingRuleHint[] = [], customQuery?: string): Promise<CrawlJobStatus> {
    return requestJson<CrawlJobStatus>('/legal-watch/crawl', {
      method: 'POST',
      body: JSON.stringify({
        categoryIds,
        maxPages,
        mode,
        existingRules,
        ...(customQuery?.trim() ? { customQuery: customQuery.trim() } : {}),
      }),
    });
  },

  stopCrawl(): Promise<CrawlJobStatus> {
    return requestJson<CrawlJobStatus>('/legal-watch/crawl/stop', {
      method: 'POST',
    });
  },

  reviewRule(id: string, reviewStatus: 'approved' | 'rejected' | 'pending'): Promise<BossExtractedRule> {
    return requestJson<BossExtractedRule>(`/legal-watch/rules/${encodeURIComponent(id)}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ reviewStatus }),
    });
  },

  approveAllPending(): Promise<{ approvedCount: number }> {
    return requestJson<{ approvedCount: number }>('/legal-watch/rules/approve-all', { method: 'POST' });
  },

  deleteRule(id: string): Promise<{ deleted: boolean; id: string }> {
    return requestJson<{ deleted: boolean; id: string }>(`/legal-watch/rules/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
