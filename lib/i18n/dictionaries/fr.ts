/**
 * French dictionary.
 * ---------------------------------------------------------------------------
 * Typed against the English reference `Dictionary`, so a key added to en.ts
 * without a French translation fails the build instead of leaking English.
 */

import type { Dictionary } from './en'

export const fr: Dictionary = {
  // Tutoiement (coach-client register), gender-neutral for the coach
  // ("Je regarde ... moi-même"). Like the English original: no digits, no
  // hint of plan changes.
  reviewBrakeFallback: (clientName) =>
    `Salut ${clientName}, merci beaucoup pour ton check-in cette semaine. ` +
    `J'apprécie vraiment ta régularité. Je regarde tes chiffres moi-même et ` +
    `je reviens vite vers toi avec la suite. Continue comme ça et ` +
    `repose-toi bien cette semaine !`,
  portal: {
    signOut: 'Se déconnecter',
    goals: {
      'Fat Loss': 'Perte de graisse',
      'Muscle Gain': 'Prise de muscle',
      Maintenance: 'Maintien',
      Recomp: 'Recomposition',
    },
    phases: {
      Cut: 'Sèche',
      Bulk: 'Prise de masse',
      Maintenance: 'Maintien',
      'Not started yet': 'Pas encore commencé',
    },
    home: {
      welcome: (firstName) => `Content de te revoir, ${firstName}`,
      coachMessage: 'Message de ton coach',
      waiting: 'Ton coach a ton check-in et te répondra ici.',
      progress: 'Progression',
      starting: 'Départ',
      current: 'Actuel',
      totalChange: 'Écart total',
      latestWeighIn: 'Dernière pesée',
      sinceLast: (kg) => `${kg} kg depuis le dernier check-in`,
      firstCheckIn: 'C’est ton premier check-in.',
      noneYet: 'Pas encore de check-in. Le premier apparaîtra ici.',
      weightTrend: 'Évolution du poids',
      needTwo: 'La courbe apparaît après deux check-ins.',
      dailyTargets: 'Objectifs du jour',
      total: 'Total',
      lastUpdated: (date) => `Dernière mise à jour le ${date}`,
      recent: 'Check-ins récents',
      submit: 'Nouveau check-in',
      startTitle: 'Commence à suivre ta progression',
      startBody: 'Envoie ton premier check-in pour voir tes chiffres ici.',
      startButton: 'Envoyer mon premier check-in',
      sleep: 'Sommeil',
      fatigue: 'Fatigue',
      edit: 'Modifier',
    },
    form: {
      title: 'Check-in de la semaine',
      prefilled: 'Repris de ton dernier check-in. Change ce qui est différent.',
      firstTime: 'Remplis tes chiffres de la semaine.',
      editTitle: 'Modifier le check-in',
      editIntro: (date) => `Ton check-in du ${date}`,
      back: 'Retour',
      reflection: 'Comment s’est vraiment passée la semaine ?',
      reflectionHint: 'Entraînement, repas, sommeil, énergie et tout ce qui s’est mis en travers. Avec tes mots.',
      reflectionHintNoFood: 'Entraînement, sommeil, énergie et tout ce qui s’est mis en travers. Avec tes mots.',
      reflectionExample: 'ex. Bons entraînements, toutes les séances faites. Mal dormi lundi et mardi à cause d’un rendu, puis récupéré. Un peu de stress en fin de semaine.',
      body: 'Corps',
      weight: 'Poids (kg)',
      nutrition: 'Nutrition',
      nutritionHint: 'Ta moyenne par jour cette semaine.',
      protein: 'Protéines',
      carbs: 'Glucides',
      fats: 'Lipides',
      wellbeing: 'Comment tu t’es senti·e',
      wellbeingHint: 'Pour toute la semaine.',
      sleep: 'Qualité du sommeil',
      sleepScale: '1 = très mauvaise, 10 = parfaite',
      fatigue: 'Fatigue',
      fatigueScale: '1 = en forme, 10 = à bout',
      cycle: 'Mon cycle peut jouer sur mon poids cette semaine',
      cycleHint: 'Coche si des changements hormonaux peuvent se voir sur la balance.',
      send: 'Envoyer le check-in',
      sending: 'Envoi…',
      save: 'Enregistrer',
      saving: 'Enregistrement…',
      cancel: 'Annuler',
    },
    scores: {
      stress: {
        label: 'Stress',
        scale: '1 = calme, 10 = débordement',
      },
      training: {
        label: 'Qualité des entraînements',
        scale: '1 = très mauvaise, 10 = au top',
      },
      hunger: {
        label: 'Faim',
        scale: '1 = jamais, 10 = tout le temps',
      },
      digestion: {
        label: 'Digestion',
        scale: '1 = très mauvaise, 10 = aucun souci',
      },
      breathing: {
        label: 'Exercices de respiration',
        scale: 'Jours cette semaine, de 0 à 7',
      },
      hrv: {
        label: 'HRV (ms)',
        scale: 'Moyenne de la semaine, depuis ta montre ou ton bracelet',
      },
    },
    errors: {
      check: 'Pas encore envoyé. Regarde les champs en rouge.',
      range: (min, max) => `Entre un nombre de ${min} à ${max}.`,
      reflectionShort: (min) => `Écris au moins ${min} caractères, pour que ton coach sache comment ça s’est passé.`,
      reflectionLong: (max) => `Reste sous ${max} caractères.`,
      failed: 'Un problème est survenu. Réessaie.',
      notFound: 'Check-in introuvable.',
      locked: 'Ton coach a déjà vu ce check-in, il ne peut plus être modifié.',
    },
  },
}
