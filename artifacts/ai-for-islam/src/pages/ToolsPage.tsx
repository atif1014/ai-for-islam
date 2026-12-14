import { useState } from 'react';
import { ArrowUpRight, Search, Wrench } from 'lucide-react';
import { useAiTools, type AiToolItem } from '@/lib/platform-api';
import { ToolLogo } from '@/components/ToolLogo';

export const AI_TOOL_CATEGORIES = [
  'All',
  'Coding',
  'App building',
  'Writing & chat',
  'Research',
  'Data & ML',
  'Local & open',
  'Automation',
  'Image & video',
  'Design',
  'Audio',
  'Productivity',
] as const;

export function ToolCard({ tool }: { tool: AiToolItem }) {
  return (
    <article className="resource-card tool-card">
      <div className="tool-card-head">
        <ToolLogo name={tool.name} logoSlug={tool.logoSlug} />
        <div className="tool-card-title-group">
          <h3>{tool.name}</h3>
          <span className="category-label">{tool.category}</span>
        </div>
      </div>

      <p className="resource-card-desc">{tool.description}</p>

      <div className="tool-good-for">
        <span className="tool-good-for-label">Good for:</span>
        <div className="skill-tags">
          {tool.departments.slice(0, 4).map((dept) => (
            <span key={dept}>{dept}</span>
          ))}
        </div>
      </div>

      <div className="resource-card-footer">
        <a
          href={tool.url}
          target="_blank"
          rel="noopener"
          className="card-action"
        >
          Visit official site <ArrowUpRight size={14} />
        </a>
      </div>
    </article>
  );
}

export function ToolsPage() {
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const toolsQuery = useAiTools({ category, q: query });
  const tools = toolsQuery.data?.tools ?? [];

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">AI Builder Stack · Curated Catalog</span>
          <h1>Best AI tools for builders: curated and regularly updated</h1>
          <p>
            Official links to the AI coding, research, writing, data, local open-weight, automation,
            design, and media tools Muslim engineers, students, educators, and community teams use to build.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="resource-count-pill">
            <Wrench size={15} />
            <span>{toolsQuery.data?.total ?? 54} curated tools</span>
          </div>
          <span className="demo-pill">Last updated Dec 13, 2026</span>
        </div>
      </div>

      <div className="directory-controls">
        <div className="search-input-wrap">
          <Search size={16} />
          <input
            type="search"
            className="field search-field"
            placeholder="Search tools by name, category, or purpose..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search AI tools"
          />
        </div>

        <div className="category-chip-bar" role="group" aria-label="Filter tools by category">
          {AI_TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-pill ${category === cat ? 'filter-selected' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {toolsQuery.isLoading ? (
        <div className="tools-grid">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div className="resource-card" key={idx}>
              <span className="skeleton-line w-28" style={{ height: 18, marginBottom: 12 }} />
              <span className="skeleton-line w-52" style={{ height: 14, marginBottom: 10 }} />
              <span className="skeleton-line w-20" style={{ height: 12 }} />
            </div>
          ))}
        </div>
      ) : tools.length === 0 ? (
        <div className="empty-state">
          <h3>No matching tools</h3>
          <p>Try clearing your search term or switching back to All categories.</p>
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              setCategory('All');
              setQuery('');
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="tools-grid">
          {tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
