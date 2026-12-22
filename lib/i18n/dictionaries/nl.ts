/**
 * Dutch dictionary.
 * ---------------------------------------------------------------------------
 * Typed against the English reference `Dictionary`, so a key added to en.ts
 * without a Dutch translation fails the build instead of leaking English.
 */

import type { Dictionary } from './en'

export const nl: Dictionary = {
  // Informal "je", gender-neutral for the coach ("Ik neem ... zelf door").
  // Like the English original: no digits, no hint of plan changes.
  reviewBrakeFallback: (clientName) =>
    `Hoi ${clientName}, bedankt voor je check-in deze week. Ik waardeer het ` +
    `echt dat je zo consequent bezig bent. Ik neem je cijfers zelf even ` +
    `goed door en laat je snel de volgende stappen weten. Ga zo door en ` +
    `rust deze week goed uit!`,
  portal: {
    signOut: 'Uitloggen',
    goals: {
      'Fat Loss': 'Vetverlies',
      'Muscle Gain': 'Spieropbouw',
      Maintenance: 'Op gewicht blijven',
      Recomp: 'Recompositie',
    },
    phases: {
      Cut: 'Cut',
      Bulk: 'Bulk',
      Maintenance: 'Onderhoud',
      'Not started yet': 'Nog niet begonnen',
    },
    home: {
      welcome: (firstName) => `Welkom terug, ${firstName}`,
      coachMessage: 'Bericht van je coach',
      waiting: 'Je coach heeft je check-in en antwoordt hier.',
      progress: 'Voortgang',
      starting: 'Begin',
      current: 'Nu',
      totalChange: 'Totaal verschil',
      latestWeighIn: 'Laatste weging',
      sinceLast: (kg) => `${kg} kg sinds de vorige check-in`,
      firstCheckIn: 'Dit is je eerste check-in.',
      noneYet: 'Nog geen check-ins. Je eerste verschijnt hier.',
      weightTrend: 'Gewichtsverloop',
      needTwo: 'Je verloop verschijnt na twee check-ins.',
      dailyTargets: 'Dagdoelen',
      total: 'Totaal',
      lastUpdated: (date) => `Laatst aangepast op ${date}`,
      recent: 'Recente check-ins',
      submit: 'Nieuwe check-in',
      startTitle: 'Begin met je voortgang bijhouden',
      startBody: 'Stuur je eerste check-in om hier je cijfers te zien.',
      startButton: 'Stuur je eerste check-in',
      sleep: 'Slaap',
      fatigue: 'Vermoeidheid',
      edit: 'Wijzigen',
    },
    form: {
      title: 'Wekelijkse check-in',
      prefilled: 'Ingevuld op basis van je vorige check-in. Pas aan wat anders is.',
      firstTime: 'Vul je cijfers van deze week in.',
      editTitle: 'Check-in wijzigen',
      editIntro: (date) => `Je check-in van ${date}`,
      back: 'Terug',
      reflection: 'Hoe ging deze week echt?',
      reflectionHint: 'Training, eten, slaap, energie en alles wat ertussen kwam. In je eigen woorden.',
      reflectionHintNoFood: 'Training, slaap, energie en alles wat ertussen kwam. In je eigen woorden.',
      reflectionExample: 'bijv. Trainen ging goed, alle sessies gedaan. Maandag en dinsdag slecht geslapen door een deadline, daarna weer hersteld. Aan het eind van de week wat stress.',
      body: 'Lichaam',
      weight: 'Gewicht (kg)',
      nutrition: 'Voeding',
      nutritionHint: 'Je gemiddelde per dag deze week.',
      protein: 'Eiwit',
      carbs: 'Koolhydraten',
      fats: 'Vetten',
      wellbeing: 'Hoe je je voelde',
      wellbeingHint: 'Voor de hele week.',
      sleep: 'Slaapkwaliteit',
      sleepScale: '1 = heel slecht, 10 = perfect',
      fatigue: 'Vermoeidheid',
      fatigueScale: '1 = fit, 10 = uitgeput',
      cycle: 'Mijn cyclus kan deze week invloed hebben op mijn gewicht',
      cycleHint: 'Vink dit aan als hormonale veranderingen op de weegschaal te zien kunnen zijn.',
      send: 'Check-in versturen',
      sending: 'Versturen…',
      save: 'Opslaan',
      saving: 'Opslaan…',
      cancel: 'Annuleren',
    },
    scores: {
      stress: {
        label: 'Stress',
        scale: '1 = rustig, 10 = overweldigd',
      },
      training: {
        label: 'Kwaliteit van je training',
        scale: '1 = heel slecht, 10 = beste sessies',
      },
      hunger: {
        label: 'Honger',
        scale: '1 = nooit honger, 10 = altijd honger',
      },
      digestion: {
        label: 'Spijsvertering',
        scale: '1 = heel slecht, 10 = geen klachten',
      },
      breathing: {
        label: 'Ademhalingsoefeningen',
        scale: 'Dagen deze week, 0 tot 7',
      },
      hrv: {
        label: 'HRV (ms)',
        scale: 'Weekgemiddelde van je wearable',
      },
    },
    errors: {
      check: 'Nog niet verstuurd. Kijk naar de rode velden.',
      range: (min, max) => `Vul een getal in van ${min} tot ${max}.`,
      reflectionShort: (min) => `Schrijf minstens ${min} tekens, zodat je coach weet hoe het ging.`,
      reflectionLong: (max) => `Houd het onder ${max} tekens.`,
      failed: 'Er ging iets mis. Probeer het opnieuw.',
      notFound: 'Check-in niet gevonden.',
      locked: 'Je coach heeft deze check-in al bekeken, dus je kunt hem niet meer wijzigen.',
    },
  },
}
