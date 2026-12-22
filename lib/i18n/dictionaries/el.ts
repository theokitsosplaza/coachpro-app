/**
 * Greek dictionary.
 * ---------------------------------------------------------------------------
 * Typed against the English reference `Dictionary`, so a key added to en.ts
 * without a Greek translation fails the build instead of leaking English.
 */

import type { Dictionary } from './en'

export const el: Dictionary = {
  // Gender-neutral phrasing throughout ("Ελέγχω προσωπικά", not "ο ίδιος/η
  // ίδια") — the coach's gender is unknown. Like the English original: no
  // digits, no hint of plan changes.
  reviewBrakeFallback: (clientName) =>
    `Γεια σου ${clientName}, ευχαριστώ πολύ για το check-in αυτής της εβδομάδας. ` +
    `Εκτιμώ πολύ τη συνέπειά σου. Ελέγχω προσωπικά τα νούμερά σου και θα ` +
    `επικοινωνήσω σύντομα μαζί σου για τα επόμενα βήματα. Συνέχισε την ` +
    `εξαιρετική δουλειά και φρόντισε να ξεκουραστείς αυτή την εβδομάδα!`,
  portal: {
    signOut: 'Αποσύνδεση',
    goals: {
      'Fat Loss': 'Απώλεια λίπους',
      'Muscle Gain': 'Μυϊκή ανάπτυξη',
      Maintenance: 'Συντήρηση',
      Recomp: 'Ανασύνθεση σώματος',
    },
    phases: {
      Cut: 'Γράμμωση',
      Bulk: 'Όγκος',
      Maintenance: 'Συντήρηση',
      'Not started yet': 'Δεν έχει ξεκινήσει',
    },
    home: {
      welcome: (firstName) => `Καλώς ήρθες ξανά, ${firstName}`,
      coachMessage: 'Μήνυμα από τον coach σου',
      waiting: 'Ο coach σου έχει το check-in σου και θα απαντήσει εδώ.',
      progress: 'Πρόοδος',
      starting: 'Αρχικό',
      current: 'Τώρα',
      totalChange: 'Συνολική αλλαγή',
      latestWeighIn: 'Τελευταίο ζύγισμα',
      sinceLast: (kg) => `${kg} kg από το προηγούμενο check-in`,
      firstCheckIn: 'Αυτό είναι το πρώτο σου check-in.',
      noneYet: 'Κανένα check-in ακόμα. Το πρώτο θα εμφανιστεί εδώ.',
      weightTrend: 'Πορεία βάρους',
      needTwo: 'Η πορεία εμφανίζεται μετά από δύο check-ins.',
      dailyTargets: 'Ημερήσιοι στόχοι',
      total: 'Σύνολο',
      lastUpdated: (date) => `Τελευταία αλλαγή ${date}`,
      recent: 'Πρόσφατα check-ins',
      submit: 'Νέο check-in',
      startTitle: 'Ξεκίνα να βλέπεις την πρόοδό σου',
      startBody: 'Στείλε το πρώτο σου check-in για να δεις εδώ τα νούμερά σου.',
      startButton: 'Στείλε το πρώτο check-in',
      sleep: 'Ύπνος',
      fatigue: 'Κούραση',
      edit: 'Αλλαγή',
    },
    form: {
      title: 'Εβδομαδιαίο check-in',
      prefilled: 'Συμπληρωμένο από το προηγούμενο check-in. Άλλαξε ό,τι είναι διαφορετικό.',
      firstTime: 'Συμπλήρωσε τα νούμερά σου για αυτή την εβδομάδα.',
      editTitle: 'Αλλαγή check-in',
      editIntro: (date) => `Το check-in σου από ${date}`,
      back: 'Πίσω',
      reflection: 'Πώς πήγε στ\' αλήθεια η εβδομάδα;',
      reflectionHint: 'Προπόνηση, φαγητό, ύπνος, ενέργεια και ό,τι άλλο μπήκε στη μέση. Με δικά σου λόγια.',
      reflectionHintNoFood: 'Προπόνηση, ύπνος, ενέργεια και ό,τι άλλο μπήκε στη μέση. Με δικά σου λόγια.',
      reflectionExample: 'π.χ. Οι προπονήσεις πήγαν καλά, τις έκανα όλες. Δευτέρα και Τρίτη κοιμήθηκα άσχημα λόγω δουλειάς, μετά συνήλθα. Λίγο άγχος προς το τέλος της εβδομάδας.',
      body: 'Σώμα',
      weight: 'Βάρος (kg)',
      nutrition: 'Διατροφή',
      nutritionHint: 'Ο μέσος όρος σου ανά μέρα αυτή την εβδομάδα.',
      protein: 'Πρωτεΐνη',
      carbs: 'Υδατάνθρακες',
      fats: 'Λιπαρά',
      wellbeing: 'Πώς ένιωσες',
      wellbeingHint: 'Για όλη την εβδομάδα.',
      sleep: 'Ποιότητα ύπνου',
      sleepScale: '1 = χάλια, 10 = τέλεια',
      fatigue: 'Κούραση',
      fatigueScale: '1 = ξεκούραστα, 10 = εξάντληση',
      cycle: 'Το βάρος μου ίσως επηρεάζεται από τον κύκλο μου αυτή την εβδομάδα',
      cycleHint: 'Τσέκαρέ το αν οι ορμονικές αλλαγές μπορεί να φαίνονται στη ζυγαριά.',
      send: 'Αποστολή check-in',
      sending: 'Αποστολή…',
      save: 'Αποθήκευση',
      saving: 'Αποθήκευση…',
      cancel: 'Ακύρωση',
    },
    scores: {
      stress: {
        label: 'Άγχος',
        scale: '1 = ηρεμία, 10 = δεν αντέχεται',
      },
      training: {
        label: 'Ποιότητα προπόνησης',
        scale: '1 = πολύ κακή, 10 = κορυφαία',
      },
      hunger: {
        label: 'Πείνα',
        scale: '1 = ποτέ, 10 = συνέχεια',
      },
      digestion: {
        label: 'Πέψη',
        scale: '1 = πολύ κακή, 10 = κανένα πρόβλημα',
      },
      breathing: {
        label: 'Ασκήσεις αναπνοής',
        scale: 'Μέρες αυτή την εβδομάδα, 0 έως 7',
      },
      hrv: {
        label: 'HRV (ms)',
        scale: 'Εβδομαδιαίος μέσος όρος από το ρολόι ή το band σου',
      },
    },
    errors: {
      check: 'Δεν στάλθηκε ακόμα. Δες τα πεδία με κόκκινο.',
      range: (min, max) => `Βάλε έναν αριθμό από ${min} έως ${max}.`,
      reflectionShort: (min) => `Γράψε τουλάχιστον ${min} χαρακτήρες, για να ξέρει ο coach σου πώς πήγε.`,
      reflectionLong: (max) => `Κράτα το κάτω από ${max} χαρακτήρες.`,
      failed: 'Κάτι πήγε στραβά. Δοκίμασε ξανά.',
      notFound: 'Το check-in δεν βρέθηκε.',
      locked: 'Ο coach σου έχει ήδη δει αυτό το check-in, οπότε δεν αλλάζει πια.',
    },
  },
}
