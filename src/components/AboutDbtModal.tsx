import {X} from 'lucide-react';
import React from 'react';
import {
  DBT_ATTRIBUTION,
  DBT_INTENSITY_SCALE,
  formatCents,
} from '../data/dbtDimeGame';

interface AboutDbtModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutDbtModal: React.FC<AboutDbtModalProps> = ({open, onClose}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-dbt-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--md-surface)] border border-[var(--md-outline-variant)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[var(--md-outline)]" />
        </div>

        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--md-outline-variant)]">
          <div>
            <h2
              id="about-dbt-title"
              className="font-display text-lg font-semibold text-[var(--md-on-surface)]"
            >
              Acknowledgements · {DBT_ATTRIBUTION.skillName}
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              {DBT_ATTRIBUTION.module} · {DBT_ATTRIBUTION.creator}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close skill reference"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-6">
          <section className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-[var(--md-on-surface)]">
              Clinical Attribution &amp; Purpose
            </h3>
            <p className="text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
              {DBT_ATTRIBUTION.summary}
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
              Source: {DBT_ATTRIBUTION.source} ({DBT_ATTRIBUTION.creator}). Adapted here with seashells to offer a calm and tactile digital ritual.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--md-surface-container)] border border-[var(--md-outline-variant)] p-4 space-y-1.5">
            <h3 className="font-display text-sm font-semibold text-[var(--md-on-surface)]">
              The Wise Mind Check
            </h3>
            <p className="text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
              {DBT_ATTRIBUTION.wiseMindNote}
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-[var(--md-on-surface)]">
              Full Intensity Scale ($0.00 to $1.00)
            </h3>
            <div className="divide-y divide-[var(--md-outline-variant)] border-y border-[var(--md-outline-variant)]">
              {DBT_INTENSITY_SCALE.map((tier) => (
                <div key={tier.cents} className="py-2.5 flex items-baseline gap-4">
                  <span className="font-mono-tabular text-xs font-semibold text-[var(--md-primary)] w-12 shrink-0">
                    {formatCents(tier.cents)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--md-on-surface)]">
                      {tier.title}
                    </p>
                    <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
                      {tier.stance}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)] p-4 space-y-1.5">
            <h3 className="font-display text-sm font-semibold text-[var(--md-on-surface)]">
              Using on Android
            </h3>
            <p className="text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
              Open this app in Chrome on Android and tap Install App (or Chrome menu &rarr; Add to Home Screen) to run it fullscreen offline like a native Material You app, with all reflections stored privately on your device.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
