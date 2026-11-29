'use client';

import React, { useState, useEffect } from 'react';
import { Icon } from '@/components/common/Icon';

interface RecentSearchesProps {
  onSelect: (keyword: string) => void;
}

const STORAGE_KEY = 'oneulmwohae_recent_searches';

export function RecentSearches({ onSelect }: RecentSearchesProps) {
  const [searches, setSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setSearches(JSON.parse(stored));
      }
    } catch (e) {
      console.warn('Failed to load recent searches:', e);
    }
  }, []);

  const handleDelete = (keyword: string) => {
    try {
      const updated = searches.filter((k) => k !== keyword);
      setSearches(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to delete recent search:', e);
    }
  };

  const handleClearAll = () => {
    try {
      setSearches([]);
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn('Failed to clear recent searches:', e);
    }
  };

  // 검색창에 포커스가 있는 동안 노출되므로, 버튼 누를 때 포커스를 잃지 않게 막는다.
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  if (searches.length === 0) {
    return <p className="px-5 py-10 text-center text-[14px] text-ink-500">최근 검색어가 없어요</p>;
  }

  return (
    <section className="pt-5" aria-label="최근 검색">
      <div className="flex items-center justify-between px-5 mb-1">
        <h2 className="text-[15px] font-bold text-ink-900">최근 검색</h2>
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={handleClearAll}
          className="h-11 text-[13px] text-ink-500 hover:text-ink-900"
        >
          전체 삭제
        </button>
      </div>
      <ul>
        {searches.map((keyword) => (
          <li key={keyword} className="flex items-center pl-5 pr-2">
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => onSelect(keyword)}
              className="flex-1 flex items-center gap-3 h-12 text-left min-w-0"
            >
              <Icon name="clock" className="w-5 h-5 text-ink-500 shrink-0" />
              <span className="text-[15px] text-ink-900 truncate">{keyword}</span>
            </button>
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => handleDelete(keyword)}
              className="w-11 h-11 flex items-center justify-center text-ink-500 hover:text-ink-900"
              aria-label={`${keyword} 삭제`}
            >
              <Icon name="x" className="w-4 h-4" strokeWidth={2} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function saveRecentSearch(keyword: string) {
  if (!keyword || !keyword.trim()) return;
  try {
    const trimmed = keyword.trim();
    const stored = localStorage.getItem(STORAGE_KEY);
    let list: string[] = stored ? JSON.parse(stored) : [];
    list = [trimmed, ...list.filter((item) => item !== trimmed)].slice(0, 10);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Failed to save recent search:', e);
  }
}
