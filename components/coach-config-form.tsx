"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { saveCoachConfig } from "@/app/(coach)/settings/actions";
import { buttonClass } from "@/components/ui/button";
import type { CoachConfig } from "@/lib/coach-config";
import { LANGUAGES, type Language } from "@/lib/i18n/languages";
import { SCORE_KEYS, SCORES, type ScoreKey } from "@/lib/scores";
import { cn } from "@/lib/utils";

const CARD = "rounded-2xl border border-hair bg-surface p-[22px] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]";

function Question({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <fieldset className={CARD}>
      <legend className="float-left w-full text-[15px] font-bold text-text">{title}</legend>
      <p className="clear-both pt-1 text-[13px] text-muted-1">{hint}</p>
      <div className="mt-4">{children}</div>
    </fieldset>
  );
}

function Choice({ type, name, checked, onChange, label, detail, disabled }: {
  type: "radio" | "checkbox";
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  detail: string;
  disabled: boolean;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-ring",
        checked
          ? "border-[color-mix(in_oklab,var(--accent)_45%,transparent)] bg-[color-mix(in_oklab,var(--accent)_10%,transparent)]"
          : "border-hair bg-surface-deep hover:border-white/15",
      )}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
      />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-text">{label}</span>
        <span className="mt-0.5 block text-[12.5px] text-muted-1">{detail}</span>
      </span>
    </label>
  );
}

/**
 * How this coach works. The same questions the first time (/setup) and later in
 * Settings, so nothing a coach chose at the start is hard to find again.
 */
export function CoachConfigForm({ initialConfig, saveLabel, onSaved }: {
  initialConfig: CoachConfig;
  saveLabel: string;
  onSaved?: () => void;
}) {
  const [config, setConfig] = useState(initialConfig);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function change(changes: Partial<CoachConfig>) {
    setSaved(false);
    setConfig((current) => ({ ...current, ...changes }));
  }
  function toggleScore(key: ScoreKey) {
    change({
      scores: config.scores.includes(key)
        ? config.scores.filter((k) => k !== key)
        : [...config.scores, key],
    });
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await saveCoachConfig({ ...config, setupDone: true });
      if ("error" in result) return setError(result.error);
      setSaved(true);
      onSaved?.();
    });
  }

  return (
    <div className="space-y-4">
      <Question title="Do you work with nutrition?" hint="Decides whether food appears anywhere in Vimafy.">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Choice
            type="radio" name="nutrition" disabled={isPending}
            checked={config.showMacros} onChange={() => change({ showMacros: true })}
            label="Yes" detail="Clients have macro targets and log what they ate. A plateau can lead to a macro proposal."
          />
          <Choice
            type="radio" name="nutrition" disabled={isPending}
            checked={!config.showMacros} onChange={() => change({ showMacros: false })}
            label="No, training only" detail="No targets, no food on the check-in, no food in the summaries. Anything already logged is kept."
          />
        </div>
      </Question>

      <Question
        title="What else do you want to know every week?"
        hint="Weight, sleep, fatigue and the client's own words are always there. Clients may leave these empty."
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SCORE_KEYS.map((key) => (
            <Choice
              key={key} type="checkbox" name="scores" disabled={isPending}
              checked={config.scores.includes(key)} onChange={() => toggleScore(key)}
              label={SCORES[key].label} detail={SCORES[key].scale}
            />
          ))}
        </div>
      </Question>

      <Question title="Who writes the reply to a client?" hint="Nothing is ever sent without you.">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Choice
            type="radio" name="reply" disabled={isPending}
            checked={config.draftClientMessage} onChange={() => change({ draftClientMessage: true })}
            label="Vimafy drafts, I edit" detail="A draft in the client's language is waiting when you open the check-in."
          />
          <Choice
            type="radio" name="reply" disabled={isPending}
            checked={!config.draftClientMessage} onChange={() => change({ draftClientMessage: false })}
            label="I write it myself" detail="You get the summary and the flags only. Good if you answer by video or voice."
          />
        </div>
      </Question>

      <Question title="How much do you want to read?" hint="What a client said is always explained in full. This only shortens the numbers.">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Choice
            type="radio" name="summary" disabled={isPending}
            checked={config.summaryStyle === "detailed"} onChange={() => change({ summaryStyle: "detailed" })}
            label="The full summary" detail="Two or three sentences per client."
          />
          <Choice
            type="radio" name="summary" disabled={isPending}
            checked={config.summaryStyle === "concise"} onChange={() => change({ summaryStyle: "concise" })}
            label="Keep it short" detail="The numbers in one clause."
          />
        </div>
      </Question>

      <Question title="Which language do your clients speak?" hint="For new clients. You can change it per client, and existing clients keep theirs.">
        <select
          aria-label="Default language for new clients"
          value={config.defaultClientLanguage}
          onChange={(e) => change({ defaultClientLanguage: e.target.value as Language })}
          disabled={isPending}
          className="h-11 w-full max-w-[280px] cursor-pointer rounded-[10px] border border-hair-2 bg-bg px-3.5 text-sm text-text focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
        >
          {Object.entries(LANGUAGES).map(([code, { label }]) => (
            <option key={code} value={code}>{label}</option>
          ))}
        </select>
      </Question>

      {error && <p role="alert" className="text-sm text-red">{error}</p>}

      <div className="flex items-center gap-3">
        <button type="button" onClick={save} disabled={isPending} className={buttonClass({ size: "lg" })}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "Saving…" : saveLabel}
        </button>
        {saved && !onSaved && (
          <span role="status" className="flex items-center gap-1.5 text-[13px] font-semibold text-green">
            <CheckCircle2 className="h-4 w-4" />Saved. Open check-ins are being read again.
          </span>
        )}
      </div>
    </div>
  );
}
