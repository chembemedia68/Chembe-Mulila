import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Search, ShieldAlert, X } from 'lucide-react';
import { WASTE_SORTING_GUIDE } from '../data/zambiaData';
import { WasteCategoryId } from '../types/iclean';
import { getWasteCategoryInfo, searchWasteSortingGuide } from '../utils/wasteLogic';

interface WasteSortingModalProps {
  open: boolean;
  onClose: () => void;
  onSelectCategoryToBook: (category: WasteCategoryId) => void;
}

export const WasteSortingModal: React.FC<WasteSortingModalProps> = ({
  open,
  onClose,
  onSelectCategoryToBook,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'recyclable' | 'special' | 'non_recyclable'>('all');

  const results = useMemo(
    () => searchWasteSortingGuide(WASTE_SORTING_GUIDE, { query, filter }),
    [query, filter]
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sorting-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-[#22342B] dark:bg-[#131E19]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-[#22342B]">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F7A4D] dark:text-emerald-400">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Smart Waste Sorting & Prep Guide</span>
            </div>
            <h2
              id="sorting-guide-title"
              className="mt-1 text-xl font-bold text-slate-900 dark:text-white"
            >
              Look Up Any Household or Commercial Item
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Verify which iclean Zm stream applies, how to prepare items, and EcoPoints earned per kg.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sorting guide"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1C2C24] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Segmented Filter Controls */}
        <div className="space-y-3 border-b border-slate-200 px-6 py-4 dark:border-[#22342B]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items (e.g. battery, mosi bottle, charcoal ash, cardboard)..."
              aria-label="Search waste sorting guide"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 dark:border-[#2A3F34] dark:bg-[#0F1A15] dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#0F1A15]">
            {(
              [
                { id: 'all', label: 'All Items' },
                { id: 'recyclable', label: 'Recyclable' },
                { id: 'special', label: 'ZEMA / Heavy Handling' },
                { id: 'non_recyclable', label: 'General & Regulated' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2C24] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {results.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No sorting guide items match &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
                className="mt-3 min-h-[40px] rounded-xl bg-[#0F7A4D] px-4 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
              >
                Reset Lookup
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#22342B]">
              {results.map((item) => {
                const cat = getWasteCategoryInfo(item.categoryId);
                const isSpecial = item.handlingTier !== 'standard';
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-4 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {cat.name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            item.recyclable
                              ? 'text-[#0F7A4D] dark:text-emerald-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {isSpecial ? (
                            <ShieldAlert className="h-3.5 w-3.5 text-[#C2651A]" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {item.recyclable ? 'Recyclable' : 'Non-Recyclable'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular font-semibold text-[#C2651A] dark:text-amber-400">
                          {cat.ecoPointsPerKg} pts/kg
                        </span>
                      </div>

                      <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                        {item.itemName}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        Prep: {item.prepTip}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategoryToBook(item.categoryId);
                        onClose();
                      }}
                      className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#192821] dark:text-slate-100 dark:hover:bg-[#1E3128] whitespace-nowrap cursor-pointer"
                    >
                      <span>Book This Category</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#0F7A4D] dark:text-emerald-400" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
