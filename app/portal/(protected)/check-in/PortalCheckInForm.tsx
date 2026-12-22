'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import type { CheckInFormErrors } from '@/lib/check-in-validation'
import { MAX_REFLECTION_LENGTH } from '@/lib/check-in-validation'
import { getDictionary, type Language } from '@/lib/i18n/languages'
import type { ScoreKey, Scores } from '@/lib/scores'
import { buttonClass } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type CheckInDefaults = {
  weight: number
  loggedProtein: number
  loggedCarbs: number
  loggedFats: number
  sleepScore: number
  fatigueScore: number
  scores: Scores
  cycleAffected?: boolean
  clientReflection?: string
}

const inputBase =
  // 16px text: anything smaller makes iPhones zoom in on the field.
  'w-full rounded-lg border border-border bg-background px-3 py-2.5 text-base text-foreground ' +
  'placeholder:text-muted-foreground/50 transition-colors ' +
  'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent ' +
  'disabled:opacity-50'

const card = 'rounded-2xl border border-border-strong bg-surface-2 p-5'

function Field({ name, label, hint, error, required, decimal, defaultValue, disabled }: {
  name: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  decimal?: boolean
  defaultValue: string
  disabled: boolean
}) {
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ')
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-foreground">
        {label} {required && <span className="text-anomaly">*</span>}
      </label>
      {/* A text field, not type="number": iPhones drop a typed comma from those. */}
      <input
        id={name}
        name={name}
        type="text"
        inputMode={decimal ? 'decimal' : 'numeric'}
        autoComplete="off"
        defaultValue={defaultValue}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(inputBase, error && 'border-anomaly focus:ring-anomaly/30')}
      />
      {hint && <p id={`${name}-hint`} className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${name}-error`} className="mt-1.5 text-xs text-anomaly">{error}</p>}
    </div>
  )
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div>
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** The client's check-in, new or being corrected. */
export function PortalCheckInForm({
  submit, defaults, language, nutrition, scores, showCycle, isEdit = false,
}: {
  submit: (prev: CheckInFormErrors, formData: FormData) => Promise<CheckInFormErrors>
  defaults: CheckInDefaults | null
  language: Language
  nutrition: boolean
  scores: ScoreKey[]
  showCycle: boolean
  isEdit?: boolean
}) {
  const [errors, action, isPending] = useActionState<CheckInFormErrors, FormData>(submit, {})
  const { form: t, scores: scoreLabels } = getDictionary(language).portal

  const typed = errors._values
  const value = (name: string, initial: string | number | undefined) =>
    typed ? typed[name] ?? '' : String(initial ?? '')
  const field = (name: string, initial: number | undefined, error?: string) => ({
    name, error, disabled: isPending, defaultValue: value(name, initial),
  })

  return (
    <form action={action} noValidate className="space-y-5">
      {errors._form && (
        <div role="alert" className="rounded-xl border border-anomaly/30 bg-anomaly-muted px-4 py-3 text-sm text-anomaly">
          {errors._form}
        </div>
      )}

      <div className={cn(card, 'space-y-3')} style={{ boxShadow: 'var(--shadow-card)' }}>
        <div>
          <label htmlFor="clientReflection" className="block font-display text-base font-semibold text-foreground">
            {t.reflection} <span className="text-anomaly">*</span>
          </label>
          <p id="reflection-hint" className="mt-1 text-xs text-muted-foreground">
            {nutrition ? t.reflectionHint : t.reflectionHintNoFood}
          </p>
        </div>
        <textarea
          id="clientReflection"
          name="clientReflection"
          rows={6}
          maxLength={MAX_REFLECTION_LENGTH}
          disabled={isPending}
          placeholder={t.reflectionExample}
          defaultValue={value('clientReflection', defaults?.clientReflection)}
          aria-invalid={errors.clientReflection ? true : undefined}
          aria-describedby="reflection-hint"
          className={cn(
            inputBase, 'min-h-[140px] resize-y leading-relaxed',
            errors.clientReflection && 'border-anomaly focus:ring-anomaly/30',
          )}
        />
        {errors.clientReflection && <p className="text-xs text-anomaly">{errors.clientReflection}</p>}
      </div>

      <div className={cn(card, 'space-y-4')} style={{ boxShadow: 'var(--shadow-card)' }}>
        <SectionTitle title={t.body} />
        <div className="max-w-[200px]">
          <Field {...field('weight', defaults?.weight, errors.weight)} label={t.weight} required decimal />
        </div>
      </div>

      {nutrition && (
        <div className={cn(card, 'space-y-4')} style={{ boxShadow: 'var(--shadow-card)' }}>
          <SectionTitle title={t.nutrition} hint={t.nutritionHint} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field {...field('loggedProtein', defaults?.loggedProtein, errors.loggedProtein)} label={`${t.protein} (g)`} required />
            <Field {...field('loggedCarbs', defaults?.loggedCarbs, errors.loggedCarbs)} label={`${t.carbs} (g)`} required />
            <Field {...field('loggedFats', defaults?.loggedFats, errors.loggedFats)} label={`${t.fats} (g)`} required />
          </div>
        </div>
      )}

      <div className={cn(card, 'space-y-4')} style={{ boxShadow: 'var(--shadow-card)' }}>
        <SectionTitle title={t.wellbeing} hint={t.wellbeingHint} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field {...field('sleepScore', defaults?.sleepScore, errors.sleepScore)} label={t.sleep} hint={t.sleepScale} required />
          <Field {...field('fatigueScore', defaults?.fatigueScore, errors.fatigueScore)} label={t.fatigue} hint={t.fatigueScale} required />
          {scores.map((key) => (
            <Field
              key={key}
              {...field(`score-${key}`, defaults?.scores[key], errors.scores?.[key])}
              label={scoreLabels[key].label}
              hint={scoreLabels[key].scale}
            />
          ))}
        </div>
      </div>

      {showCycle && (
        <label
          className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border-strong bg-surface-2 px-5 py-4 transition-colors hover:bg-surface-3"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <input
            type="checkbox"
            name="cycleAffected"
            value="on"
            defaultChecked={typed ? typed.cycleAffected === 'on' : defaults?.cycleAffected}
            disabled={isPending}
            className="mt-0.5 h-4 w-4 accent-accent"
          />
          <span>
            <span className="block text-sm font-medium text-foreground">{t.cycle}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{t.cycleHint}</span>
          </span>
        </label>
      )}

      <div className="flex flex-col gap-3 pt-1">
        <button type="submit" disabled={isPending} className={buttonClass({ size: 'lg', className: 'w-full' })}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEdit ? (isPending ? t.saving : t.save) : (isPending ? t.sending : t.send)}
        </button>
        <Link href="/portal" className={buttonClass({ variant: 'secondary', size: 'lg', className: 'w-full' })}>
          {t.cancel}
        </Link>
      </div>
    </form>
  )
}
