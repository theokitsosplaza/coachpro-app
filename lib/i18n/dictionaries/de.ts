/**
 * German dictionary.
 * ---------------------------------------------------------------------------
 * Typed against the English reference `Dictionary`, so a key added to en.ts
 * without a German translation fails the build instead of leaking English.
 */

import type { Dictionary } from './en'

export const de: Dictionary = {
  // Informal "du", gender-neutral for the coach ("Ich schaue mir ... selbst
  // an"). Like the English original: no digits, no hint of plan changes.
  reviewBrakeFallback: (clientName) =>
    `Hallo ${clientName}, danke dir für deinen Check-in diese Woche. ` +
    `Ich weiß es wirklich zu schätzen, dass du so konsequent dranbleibst. ` +
    `Ich schaue mir deine Zahlen gerade selbst genau an und melde mich bald ` +
    `mit den nächsten Schritten bei dir. Mach weiter so und ruh dich diese ` +
    `Woche gut aus!`,
  portal: {
    signOut: 'Abmelden',
    goals: {
      'Fat Loss': 'Fettabbau',
      'Muscle Gain': 'Muskelaufbau',
      Maintenance: 'Gewicht halten',
      Recomp: 'Rekomposition',
    },
    phases: {
      Cut: 'Diät',
      Bulk: 'Aufbau',
      Maintenance: 'Erhalt',
      'Not started yet': 'Noch nicht gestartet',
    },
    home: {
      welcome: (firstName) => `Willkommen zurück, ${firstName}`,
      coachMessage: 'Nachricht von deinem Coach',
      waiting: 'Dein Coach hat dein Check-in und antwortet hier.',
      progress: 'Fortschritt',
      starting: 'Start',
      current: 'Aktuell',
      totalChange: 'Gesamt',
      latestWeighIn: 'Letztes Wiegen',
      sinceLast: (kg) => `${kg} kg seit dem letzten Check-in`,
      firstCheckIn: 'Das ist dein erstes Check-in.',
      noneYet: 'Noch keine Check-ins. Dein erstes erscheint hier.',
      weightTrend: 'Gewichtsverlauf',
      needTwo: 'Dein Verlauf erscheint nach zwei Check-ins.',
      dailyTargets: 'Tagesziele',
      total: 'Gesamt',
      lastUpdated: (date) => `Zuletzt geändert am ${date}`,
      recent: 'Letzte Check-ins',
      submit: 'Neues Check-in',
      startTitle: 'Behalte deinen Fortschritt im Blick',
      startBody: 'Schick dein erstes Check-in, um hier deine Zahlen zu sehen.',
      startButton: 'Erstes Check-in senden',
      sleep: 'Schlaf',
      fatigue: 'Müdigkeit',
      edit: 'Ändern',
    },
    form: {
      title: 'Wöchentliches Check-in',
      prefilled: 'Aus deinem letzten Check-in übernommen. Ändere, was anders ist.',
      firstTime: 'Trag deine Zahlen für diese Woche ein.',
      editTitle: 'Check-in ändern',
      editIntro: (date) => `Dein Check-in vom ${date}`,
      back: 'Zurück',
      reflection: 'Wie lief die Woche wirklich?',
      reflectionHint: 'Training, Essen, Schlaf, Energie und alles, was dazwischenkam. In deinen eigenen Worten.',
      reflectionHintNoFood: 'Training, Schlaf, Energie und alles, was dazwischenkam. In deinen eigenen Worten.',
      reflectionExample: 'z. B. Training lief gut, alle Einheiten gemacht. Montag und Dienstag wegen einer Deadline schlecht geschlafen, danach erholt. Gegen Ende der Woche etwas Stress.',
      body: 'Körper',
      weight: 'Gewicht (kg)',
      nutrition: 'Ernährung',
      nutritionHint: 'Dein Tagesdurchschnitt in dieser Woche.',
      protein: 'Eiweiß',
      carbs: 'Kohlenhydrate',
      fats: 'Fette',
      wellbeing: 'Wie du dich gefühlt hast',
      wellbeingHint: 'Für die ganze Woche.',
      sleep: 'Schlafqualität',
      sleepScale: '1 = sehr schlecht, 10 = perfekt',
      fatigue: 'Müdigkeit',
      fatigueScale: '1 = fit, 10 = erschöpft',
      cycle: 'Mein Zyklus könnte mein Gewicht diese Woche beeinflussen',
      cycleHint: 'Hak das an, wenn sich hormonelle Veränderungen auf der Waage zeigen könnten.',
      send: 'Check-in senden',
      sending: 'Wird gesendet…',
      save: 'Speichern',
      saving: 'Wird gespeichert…',
      cancel: 'Abbrechen',
    },
    scores: {
      stress: {
        label: 'Stress',
        scale: '1 = ruhig, 10 = überfordert',
      },
      training: {
        label: 'Trainingsqualität',
        scale: '1 = sehr schlecht, 10 = beste Einheiten',
      },
      hunger: {
        label: 'Hunger',
        scale: '1 = nie, 10 = ständig',
      },
      digestion: {
        label: 'Verdauung',
        scale: '1 = sehr schlecht, 10 = keine Beschwerden',
      },
      breathing: {
        label: 'Atemübungen',
        scale: 'Tage in dieser Woche, 0 bis 7',
      },
      hrv: {
        label: 'HRV (ms)',
        scale: 'Wochendurchschnitt von deinem Wearable',
      },
    },
    errors: {
      check: 'Noch nicht gesendet. Schau dir die rot markierten Felder an.',
      range: (min, max) => `Gib eine Zahl von ${min} bis ${max} ein.`,
      reflectionShort: (min) => `Schreib mindestens ${min} Zeichen, damit dein Coach weiß, wie es lief.`,
      reflectionLong: (max) => `Bleib unter ${max} Zeichen.`,
      failed: 'Etwas ist schiefgelaufen. Bitte versuch es noch einmal.',
      notFound: 'Check-in nicht gefunden.',
      locked: 'Dein Coach hat dieses Check-in schon angesehen, deshalb lässt es sich nicht mehr ändern.',
    },
  },
}
