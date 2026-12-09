import {ArrowLeft, Check, Minus, Trash2, X} from 'lucide-react';
import React, {useState} from 'react';
import {
  DBT_QUESTIONS,
  getAssessmentForCents,
} from '../data/dbtDimeGame';
import {ReflectionEntry} from '../utils/storage';

interface HistorySheetProps {
  open: boolean;
  entries: ReflectionEntry[];
  onClose: () => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const HistorySheet: React.FC<HistorySheetProps> = ({
  open,
  entries,
  onClose,
  onDeleteEntry,
  onClearAll,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  if (!open) return null;

  const selectedEntry = entries.find((e) => e.id === selectedId) ?? null;

  const handleClose = () => {
    setSelectedId(null);
    setConfirmClearAll(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-sheet-title"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--md-surface)] border border-[var(--md-outline-variant)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[var(--md-outline)]" />
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[var(--md-outline-variant)]">
          <div className="flex items-center gap-2 min-w-0">
            {selectedEntry && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Back to saved reflections"
                className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface)] cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div className="min-w-0">
              <h2
                id="history-sheet-title"
                className="font-display text-lg font-semibold text-[var(--md-on-surface)] truncate"
              >
                {selectedEntry ? 'Saved Reflection' : 'Local Reflection History'}
              </h2>
              <p className="text-xs text-[var(--md-on-surface-variant)] font-mono-tabular">
                {selectedEntry
                  ? `${formatDate(selectedEntry.createdAt)} · ${Math.round(selectedEntry.totalCents / 10)} / 10 shells`
                  : `${entries.length} ${entries.length === 1 ? 'reflection' : 'reflections'} saved on this device`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close history"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 flex-1">
          {selectedEntry ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[var(--md-surface-container)] border border-[var(--md-outline-variant)] p-4 space-y-2">
                {selectedEntry.recipient && (
                  <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
                    Asking {selectedEntry.recipient}
                  </p>
                )}
                <p className="text-base font-medium text-[var(--md-on-surface)] leading-snug">
                  “{selectedEntry.targetQuestion}”
                </p>
              </div>

              {(() => {
                const assessment = getAssessmentForCents(
                  selectedEntry.totalCents,
                );
                const shellCount = Math.round(selectedEntry.totalCents / 10);
                return (
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-mono-tabular text-2xl font-semibold text-[var(--md-primary)]">
                        {shellCount} / 10 shells
                      </span>
                      <span className="text-xs font-mono-tabular text-[var(--md-on-surface-variant)]">
                        {shellCount} {shellCount === 1 ? 'seashell' : 'seashells'}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-[var(--md-on-surface)]">
                      {assessment.title}
                    </h3>
                    <p className="text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                      {assessment.guidance}
                    </p>
                  </div>
                );
              })()}

              <div className="space-y-2">
                <h4 className="font-display text-sm font-semibold text-[var(--md-on-surface)]">
                  Question Breakdown
                </h4>
                <div className="divide-y divide-[var(--md-outline-variant)] border-y border-[var(--md-outline-variant)]">
                  {DBT_QUESTIONS.map((q, idx) => {
                    const ans = selectedEntry.answers[idx];
                    const isYes = ans === 'yes';
                    return (
                      <div
                        key={q.id}
                        className="py-2.5 flex items-start justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--md-on-surface-variant)] font-mono-tabular">
                            {String(q.id).padStart(2, '0')} · {q.factor}
                          </p>
                          <p className="text-sm text-[var(--md-on-surface)] mt-0.5">
                            {q.prompt}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-mono-tabular shrink-0 mt-0.5 ${
                            isYes
                              ? 'text-[var(--md-primary)] font-semibold'
                              : 'text-[var(--md-on-surface-variant)]'
                          }`}
                        >
                          {isYes ? (
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {isYes ? 'Yes · +1 shell' : 'No'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteEntry(selectedEntry.id);
                    setSelectedId(null);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full text-xs font-medium text-[var(--md-danger)] hover:bg-[var(--md-surface-container)] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Delete entry</span>
                </button>
              </div>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-base font-semibold text-[var(--md-on-surface)]">
                No saved reflections yet
              </p>
              <p className="text-sm text-[var(--md-on-surface-variant)] max-w-xs mx-auto">
                Complete a 10-question check-in and your result will appear here, stored privately on your device.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--md-outline-variant)] border-y border-[var(--md-outline-variant)]">
              {entries.map((entry) => {
                const shellCount = Math.round(entry.totalCents / 10);
                return (
                  <div
                    key={entry.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      className="flex-1 min-w-0 text-left min-h-[44px] py-1 cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 text-xs text-[var(--md-on-surface-variant)] font-mono-tabular">
                        <span>{formatDate(entry.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[var(--md-primary)]">
                          {shellCount}/10 shells
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[var(--md-on-surface)] truncate group-hover:text-[var(--md-primary)] transition-colors">
                        {entry.recipient ? `${entry.recipient}: ` : ''}
                        {entry.targetQuestion}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)] truncate">
                        {entry.assessmentTitle}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete reflection: ${entry.targetQuestion}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-danger)] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {!selectedEntry && entries.length > 0 && (
          <div className="px-6 py-3.5 border-t border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] flex items-center justify-between gap-3">
            {confirmClearAll ? (
              <>
                <span className="text-xs text-[var(--md-danger)] font-medium">
                  Erase all {entries.length} saved reflections?
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="min-h-[44px] px-3.5 py-2 rounded-full text-xs font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClearAll(false);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-full bg-[var(--md-danger)] text-[var(--md-on-danger)] text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    Confirm Erase
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="text-xs text-[var(--md-on-surface-variant)]">
                  Stored privately in browser storage
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="min-h-[44px] px-3.5 py-2 rounded-full text-xs font-medium text-[var(--md-danger)] hover:bg-[var(--md-surface-container-high)] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Clear History
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
