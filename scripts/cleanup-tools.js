#!/usr/bin/env node
// One-off cleanup for the 2026-12-07 bulk tool import.
// Keeps original tools, partner submissions, and a curated allowlist of
// well-known products; emits SQL that removes everything else.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BACKUP = path.join(ROOT, 'work', 'posts-full-backup-20261213.json');
const SUBMISSIONS = path.join(ROOT, 'work', 'partner-submissions.json');
const OUT_SQL = path.join(ROOT, 'work', 'cleanup-tools.sql');
const OUT_KEEP = path.join(ROOT, 'work', 'keep-tools.json');

const ORIGINAL_CUTOFF = '2026-12-01';

const TIER1 = [
  'deepmind', 'anthropic', 'openai-2', 'perplexity', 'grok', 'midjourney',
  'runwayml', 'pika', 'suno', 'github-2', 'v0', 'huggingface-2', 'dify',
  'n8n', 'ollama', 'chat-5', 'try-4', 'heygen', 'bing-31', 'udio',
  'replicate', 'sdk', 'llama', 'meta-2', 'copilot', 'designer', 'aws',
  'docs-2', 'figma-2', 'canva-3',
];

const TIER2 = [
  'aistudio-2', 'notebooklm', 'imagen', 'antigravity', 'translate', 'google',
  'stitch', 'mixboard', 'jax', 'codeium', 'replit', 'tabnine', 'adobe-2',
  'podcast', 'stableaudio', 'lumalabs-2', 'haiper', 'd-id',
];

const TIER3 = [
  'tongyi', 'tingwu', 'modelscope-2', 'qwenwork-2', 'page', 'volcengine-2',
  'dis-3', 'promptpilot', 'codebuddy', 'ima-app', 'hunyuan', 'dis-2',
  'wenxin', 'comate', 'agents', 'wenku', 'fanyi', 'miaoda', 'xiling',
  'think', 'aistudio', 'bigmodel-2', 'codegeex', 'z', 'zcode-ai',
  'chatglm', 'kimi-3', 'chat-3', 'hub', 'codeflicker', 'chat-2', 'miaohua',
  'iflyrec', 'zhiwen', 'xfyun', 'baai',
];

function normalizeUrl(value) {
  try {
    const url = new URL(value);
    return `${url.hostname.replace(/^www\./, '')}${url.pathname.replace(/\/+$/, '')}`.toLowerCase();
  } catch {
    return '';
  }
}

function sqlList(values) {
  return values.map((value) => `'${String(value).replace(/'/g, "''")}'`).join(', ');
}

function main() {
  const posts = JSON.parse(fs.readFileSync(BACKUP, 'utf8'));
  const submissions = JSON.parse(fs.readFileSync(SUBMISSIONS, 'utf8'));
  const tools = posts.filter((post) => post.kind === 'tool');
  const toolByUrl = new Map();

  for (const tool of tools) {
    for (const url of [tool.official_url, tool.recommend_url, tool.source_url]) {
      const key = normalizeUrl(url);
      if (key) toolByUrl.set(key, tool);
    }
  }

  const partnerSlugs = new Set();
  for (const submission of submissions) {
    const key = normalizeUrl(submission.url);
    const tool = toolByUrl.get(key) || [...toolByUrl.entries()].find(([k]) => k.startsWith(key.split('/')[0]))?.[1];
    if (tool) partnerSlugs.add(tool.slug);
  }

  const originalSlugs = tools
    .filter((tool) => tool.created_at < ORIGINAL_CUTOFF)
    .map((tool) => tool.slug);

  const curated = new Set([...TIER1, ...TIER2, ...TIER3]);
  const existing = new Set(tools.map((tool) => tool.slug));
  const missing = [...curated].filter((slug) => !existing.has(slug));
  const keep = new Set([...originalSlugs, ...partnerSlugs, ...curated]);

  const keepRows = tools
    .filter((tool) => keep.has(tool.slug))
    .map((tool) => ({
      slug: tool.slug,
      title: tool.title,
      created_at: tool.created_at,
      source: originalSlugs.includes(tool.slug)
        ? 'original'
        : partnerSlugs.has(tool.slug)
          ? 'partner'
          : 'curated',
    }));

  const sql = [
    '-- Remove bulk-imported tools that are not original, partner, or curated.',
    `DELETE FROM posts WHERE kind = 'tool' AND slug NOT IN (${sqlList([...keep])});`,
    '',
    '-- Rank well-known tools first. toolSort() uses featured, then hot_score.',
    `UPDATE posts SET featured = 1, hot_score = 100 WHERE slug IN (${sqlList(TIER1)});`,
    `UPDATE posts SET featured = 1, hot_score = 95 WHERE slug IN (${sqlList(TIER2)});`,
    `UPDATE posts SET featured = 1, hot_score = 90 WHERE slug IN (${sqlList(TIER3)});`,
    '',
    '-- Original tools stay visible and keep their editorial ordering.',
    `UPDATE posts SET featured = 1 WHERE slug IN (${sqlList(originalSlugs)});`,
  ].join('\n');

  fs.writeFileSync(OUT_SQL, `${sql}\n`, 'utf8');
  fs.writeFileSync(OUT_KEEP, JSON.stringify(keepRows, null, 2), 'utf8');

  console.log(`tools total: ${tools.length}`);
  console.log(`original: ${originalSlugs.length}`);
  console.log(`partner: ${partnerSlugs.size}`);
  console.log(`curated: ${curated.size}`);
  console.log(`keep: ${keep.size}`);
  console.log(`delete: ${tools.length - keep.size}`);
  console.log(`missing curated slugs: ${missing.length}${missing.length ? ` (${missing.join(', ')})` : ''}`);
}

main();
