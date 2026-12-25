import { useEffect } from 'react';
import { ChevronRight, MessageSquare, X } from 'lucide-react';
import type { ActiveDialogue } from '../game/types';

interface DialogueModalProps {
  dialogue: ActiveDialogue;
  onAdvance: () => void;
  onClose: () => void;
}

export function DialogueModal({ dialogue, onAdvance, onClose }: DialogueModalProps) {
  const isLast = dialogue.lineIndex >= dialogue.lines.length - 1;
  const line = dialogue.lines[dialogue.lineIndex] ?? '';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyF' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation();
        onAdvance();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onAdvance, onClose]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center px-3 sm:bottom-8 sm:px-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${dialogue.name} bilan suhbat`}
      data-testid="dialogue-modal"
    >
      <div className="panel-surface pointer-events-auto flex w-full max-w-xl flex-col gap-3 rounded-3xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/25 text-white shadow-inner"
              style={{ backgroundColor: dialogue.color }}
            >
              <MessageSquare className="h-4 w-4" />
            </span>
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className="font-display text-base font-bold text-[#FFD36B] sm:text-lg"
                  data-testid="dialogue-name"
                >
                  {dialogue.name}
                </h3>
                <span
                  className="rounded-lg border border-white/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                  style={{ backgroundColor: dialogue.color }}
                >
                  {dialogue.role}
                </span>
              </div>
              <span className="tabular-nums text-[11px] font-bold text-[#CBD7E5]/80">
                {dialogue.lineIndex + 1} / {dialogue.lines.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Suhbatni yopish"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#294B70] text-white hover:bg-[#355f8d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p
          className="min-h-[3.2rem] text-sm font-semibold leading-relaxed text-[#F4FBFF] sm:text-[15px]"
          data-testid="dialogue-text"
        >
          {line}
        </p>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[11px] font-bold text-[#CBD7E5]/75">
            [F] / [Enter] davom etish
          </span>
          <button
            type="button"
            onClick={onAdvance}
            data-testid="dialogue-next"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#FFF2B2] bg-[#FFD36B] px-4 py-2 text-xs font-black tracking-wide text-[#172A45] transition-transform hover:brightness-105 active:scale-95"
          >
            <span>{isLast ? 'YOPISH' : 'KEYINGI'}</span>
            {!isLast && <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
