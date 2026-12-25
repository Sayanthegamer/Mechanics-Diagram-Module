import React, { useMemo, useState } from 'react';
import { Search, ChevronDown, ChevronRight, X } from 'lucide-react';
import { CHAPTERS, CATALOG } from '../data/catalog';
import type { ClassLevel, SimulationItem } from '../data/catalog';

interface ChapterSidebarProps {
  activeId: string;
  searchInputRef: React.RefObject<HTMLInputElement>;
  onSelect: (item: SimulationItem) => void;
}

export const ChapterSidebar: React.FC<ChapterSidebarProps> = ({
  activeId,
  searchInputRef,
  onSelect,
}) => {
  const [filterClass, setFilterClass] = useState<'All' | ClassLevel>('All');
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHAPTERS.filter((ch) => filterClass === 'All' || ch.classLevel === filterClass)
      .map((ch) => {
        const items = CATALOG.filter((item) => {
          if (item.chapterId !== ch.id) return false;
          if (!q) return true;
          return (
            item.title.toLowerCase().includes(q) ||
            ch.title.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.formulas.some((f) => f.toLowerCase().includes(q))
          );
        });
        return { chapter: ch, items };
      })
      .filter((g) => g.items.length > 0);
  }, [filterClass, query]);

  const totalShown = grouped.reduce((acc, g) => acc + g.items.length, 0);

  const toggleChapter = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside className="w-[268px] shrink-0 h-full flex flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-sidebar)] select-none">
      {/* Search & Class Filter Header */}
      <div className="p-3 space-y-2.5 border-b border-[var(--border-hairline)]">
        <div className="relative flex items-center">
          <Search
            className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapters or formulas"
            className="w-full h-8 pl-8 pr-8 rounded-lg bg-[var(--bg-page)] border border-[var(--border-hairline)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors duration-150"
          />
          {query ? (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          ) : (
            <span className="keycap absolute right-2">/</span>
          )}
        </div>

        {/* Segmented Class Filter */}
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-hairline)]">
          {(['All', 'Class 11', 'Class 12'] as const).map((tab) => {
            const active = filterClass === tab;
            return (
              <button
                key={tab}
                onClick={() => setFilterClass(tab)}
                className={`h-7 rounded-md text-[12px] font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[var(--bg-raised)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chapter Tree */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3">
        {grouped.length === 0 ? (
          <div className="px-3 py-8 text-center text-[13px] text-[var(--text-muted)]">
            No matching simulations
          </div>
        ) : (
          grouped.map(({ chapter, items }) => {
            const isCollapsed = collapsed[chapter.id] && !query;
            return (
              <div key={chapter.id}>
                <button
                  onClick={() => toggleChapter(chapter.id)}
                  className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-left hover:bg-[var(--bg-raised)]/60 transition-colors duration-150"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                    )}
                    <span className="text-[12px] font-medium text-[var(--text-secondary)] truncate">
                      {chapter.title}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] ml-2 shrink-0">
                    {items.length}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="mt-1 space-y-0.5 pl-2">
                    {items.map((item) => {
                      const isActive = item.id === activeId;
                      return (
                        <button
                          key={item.id}
                          onClick={() => onSelect(item)}
                          className={`w-full h-8 px-2.5 rounded-lg flex items-center justify-between gap-2 text-left text-[13px] transition-colors duration-150 ${
                            isActive
                              ? 'bg-[var(--bg-raised)] text-[var(--text-primary)] font-medium border border-[var(--border-hairline)]'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)]/50 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isActive ? 'bg-[var(--accent)]' : 'bg-transparent'
                              }`}
                            />
                            <span className="truncate">{item.title}</span>
                          </div>
                          {item.isNew && (
                            <span className="text-[10px] font-mono text-[var(--accent)] shrink-0">
                              new
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer summary count */}
      <div className="h-8 px-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
        <span>{grouped.length} chapters</span>
        <span>{totalShown} simulations</span>
      </div>
    </aside>
  );
};
