'use client';

import React, { useState, useEffect } from 'react';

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

  if (searches.length === 0) return null;

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
      <span className="text-[11px] font-semibold text-slate-400 shrink-0">최근 검색:</span>
      {searches.map((keyword) => (
        <span
          key={keyword}
          onClick={() => onSelect(keyword)}
          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-full shrink-0 cursor-pointer select-none transition-colors"
        >
          <span>{keyword}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(keyword);
            }}
            className="p-0.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-300/50"
            aria-label={`${keyword} 삭제`}
          >
            ×
          </button>
        </span>
      ))}
    </div>
  );
}

export function saveRecentSearch(keyword: string) {
  if (!keyword || !keyword.trim()) return;
  try {
    const trimmed = keyword.trim();
    const stored = localStorage.getItem(STORAGE_KEY);
    let list: string[] = stored ? JSON.parse(stored) : [];
    list = [trimmed, ...list.filter((item) => item !== trimmed)].slice(0, 5);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Failed to save recent search:', e);
  }
}
