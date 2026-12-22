/**
 * English dictionary — the REFERENCE dictionary.
 * ---------------------------------------------------------------------------
 * Its inferred shape (`Dictionary`) is the contract every other language file
 * must satisfy, so adding a key here forces every translation to provide it
 * (a missing key is a compile error, never a silent English leak).
 *
 * Entries that need interpolation are functions, not template strings, so
 * word order can differ per language.
 */

import type { ScoreKey } from '@/lib/scores'

export const en = {
  /**
   * Client-facing reply substituted by the post-call safety guardrail when the
   * engine's "review" brake is active but the model still emitted a digit in
   * clientMessage (see lib/ai-coach.ts). Must contain NO digits and NO hint of
   * plan changes.
   */
  reviewBrakeFallback: (clientName: string) =>
    `Hi ${clientName}, thanks so much for checking in this week. ` +
    `I really appreciate you staying consistent. I'm going over your ` +
    `numbers myself and will be in touch soon with your next steps. ` +
    `Keep up the great work and rest well this week!`,
  /** Everything the client sees in the portal once signed in. */
  portal: {
    signOut: 'Sign out',
    goals: { 'Fat Loss': 'Fat loss', 'Muscle Gain': 'Muscle gain', Maintenance: 'Maintenance', Recomp: 'Recomposition' } as Record<string, string>,
    phases: { Cut: 'Cut', Bulk: 'Bulk', Maintenance: 'Maintenance', 'Not started yet': 'Not started yet' } as Record<string, string>,
    home: {
      welcome: (firstName: string) => `Welcome back, ${firstName}`,
      coachMessage: 'Message from your coach',
      waiting: 'Your coach has your check-in and will reply here.',
      progress: 'Progress',
      starting: 'Starting',
      current: 'Current',
      totalChange: 'Total change',
      latestWeighIn: 'Latest weigh-in',
      sinceLast: (kg: string) => `${kg} kg since last check-in`,
      firstCheckIn: 'This is your first check-in.',
      noneYet: 'No check-ins yet. Your first one will appear here.',
      weightTrend: 'Weight trend',
      needTwo: 'Your trend appears after two check-ins.',
      dailyTargets: 'Daily targets',
      total: 'Total',
      lastUpdated: (date: string) => `Last updated ${date}`,
      recent: 'Recent check-ins',
      submit: 'New check-in',
      startTitle: 'Start tracking your progress',
      startBody: 'Send your first check-in to see your numbers here.',
      startButton: 'Send your first check-in',
      sleep: 'Sleep',
      fatigue: 'Fatigue',
      edit: 'Edit',
    },
    form: {
      title: 'Weekly check-in',
      prefilled: 'Filled in from your last check-in. Change what is different.',
      firstTime: 'Fill in your numbers for this week.',
      editTitle: 'Edit check-in',
      editIntro: (date: string) => `Your check-in from ${date}`,
      back: 'Back',
      reflection: 'How did this week really go?',
      reflectionHint: 'Training, food, sleep, energy, and anything in life that got in the way. In your own words.',
      reflectionHintNoFood: 'Training, sleep, energy, and anything in life that got in the way. In your own words.',
      reflectionExample: 'e.g. Training felt strong, all sessions done. Slept badly on Monday and Tuesday because of a deadline, then recovered. A bit stressed by the end of the week.',
      body: 'Body',
      weight: 'Weight (kg)',
      nutrition: 'Nutrition',
      nutritionHint: 'Your average per day this week.',
      protein: 'Protein',
      carbs: 'Carbs',
      fats: 'Fats',
      wellbeing: 'How you felt',
      wellbeingHint: 'For the whole week.',
      sleep: 'Sleep quality',
      sleepScale: '1 = terrible, 10 = perfect',
      fatigue: 'Fatigue',
      fatigueScale: '1 = fresh, 10 = exhausted',
      cycle: 'My weight may be affected by my cycle this week',
      cycleHint: 'Tick this if hormonal changes might show on the scale.',
      send: 'Send check-in',
      sending: 'Sending…',
      save: 'Save changes',
      saving: 'Saving…',
      cancel: 'Cancel',
    },
    scores: {
      stress: { label: 'Stress', scale: '1 = calm, 10 = overwhelmed' },
      training: { label: 'Training quality', scale: '1 = very poor, 10 = best sessions' },
      hunger: { label: 'Hunger', scale: '1 = never hungry, 10 = always hungry' },
      digestion: { label: 'Digestion', scale: '1 = very poor, 10 = no problems' },
      breathing: { label: 'Breathing practice', scale: 'Days this week, 0 to 7' },
      hrv: { label: 'HRV (ms)', scale: 'Weekly average from your wearable' },
    } as Record<ScoreKey, { label: string; scale: string }>,
    errors: {
      check: 'Not sent yet. Check the fields marked in red.',
      range: (min: number, max: number) => `Enter a number from ${min} to ${max}.`,
      reflectionShort: (min: number) => `Write at least ${min} characters, so your coach knows how it went.`,
      reflectionLong: (max: number) => `Keep it under ${max} characters.`,
      failed: 'Something went wrong. Please try again.',
      notFound: 'Check-in not found.',
      locked: 'Your coach has already reviewed this check-in, so it can no longer be changed.',
    },
  },
}

export type Dictionary = typeof en
