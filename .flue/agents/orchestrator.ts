import type { FlueContext } from '@flue/sdk/client';
import * as v from 'valibot';

export const triggers = { webhook: true };

interface ResearchResult {
  source: 'wiki' | 'sec';
  company?: string;
  topic: string;
  findings: string;
  confidence: 'low' | 'medium' | 'high';
}

export default async function ({ init, payload }: FlueContext) {
  const agent = await init({ model: 'anthropic/claude-sonnet-4-6' });
  const session = await agent.session();

  const topic = payload.topic as string;
  const companies = (payload.companies as string[]) || [];

  console.error(`[Orchestrator] Starting research for topic: ${topic}`);

  // 并行分发任务给子 Agent
  const [wikiResults, secResults] = await Promise.all([
    session.task(
      `Research AI companies related to: ${topic}. Companies: ${companies.join(', ') || 'All AI companies'}. ` +
      `Use Firecrawl to search for recent news, blog posts, and official announcements. ` +
      `Extract key findings about partnerships, product launches, funding, and strategic moves.`,
      {
        cwd: '/workspace',
        role: 'researcher',
        result: v.array(v.object({
          company: v.string(),
          source: v.string(),
          findings: v.string(),
          url: v.optional(v.string()),
          date: v.optional(v.string()),
        })),
      }
    ),
    session.task(
      `Search SEC filings for companies discussing: ${topic}. ` +
      `Focus on 10-K, 10-Q, and 8-K filings from AI-related companies. ` +
      `Identify mentions, quantify frequency, and extract key quotes.`,
      {
        cwd: '/workspace',
        role: 'analyst',
        result: v.array(v.object({
          company: v.string(),
          ticker: v.string(),
          filing_type: v.string(),
          filing_date: v.string(),
          mentions: v.number(),
          excerpt: v.string(),
        })),
      }
    ),
  ]);

  console.error(`[Orchestrator] Wiki: ${wikiResults.length} results, SEC: ${secResults.length} results`);

  // 交叉验证
  const crossValidated = await session.skill('cross-validate', {
    args: { topic, wiki: wikiResults, sec: secResults },
    result: v.object({
      summary: v.string(),
      confirmed: v.array(v.object({
        point: v.string(),
        wiki_sources: v.array(v.string()),
        sec_sources: v.array(v.string()),
        confidence: v.picklist(['low', 'medium', 'high']),
      })),
      discrepancies: v.array(v.object({
        point: v.string(),
        wiki_view: v.string(),
        sec_view: v.string(),
      })),
    }),
  });

  console.error(`[Orchestrator] Cross-validation complete: ${crossValidated.confirmed.length} confirmed points`);

  // 更新 Obsidian
  const wikiUpdateResult = await session.skill('obsidian-sync', {
    args: {
      type: 'wiki-findings',
      topic,
      results: wikiResults,
      timestamp: new Date().toISOString(),
    },
  });

  const secUpdateResult = await session.skill('obsidian-sync', {
    args: {
      type: 'sec-findings',
      topic,
      results: secResults,
      timestamp: new Date().toISOString(),
    },
  });

  return {
    topic,
    wiki_count: wikiResults.length,
    sec_count: secResults.length,
    cross_validation: crossValidated,
    obsidian_sync: {
      wiki_updated: wikiUpdateResult.success,
      sec_updated: secUpdateResult.success,
    },
  };
}