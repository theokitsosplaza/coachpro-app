/**
 * Spanish dictionary.
 * ---------------------------------------------------------------------------
 * Typed against the English reference `Dictionary`, so a key added to en.ts
 * without a Spanish translation fails the build instead of leaking English.
 */

import type { Dictionary } from './en'

export const es: Dictionary = {
  // Informal "tú", gender-neutral for the coach ("Estoy revisando", not
  // "yo mismo/misma"). Like the English original: no digits, no hint of
  // plan changes.
  reviewBrakeFallback: (clientName) =>
    `Hola ${clientName}, muchas gracias por tu check-in de esta semana. ` +
    `Valoro mucho tu constancia. Estoy revisando tus números personalmente ` +
    `y muy pronto te escribo con los próximos pasos. ¡Sigue así y descansa ` +
    `bien esta semana!`,
  portal: {
    signOut: 'Cerrar sesión',
    goals: {
      'Fat Loss': 'Pérdida de grasa',
      'Muscle Gain': 'Ganancia muscular',
      Maintenance: 'Mantenimiento',
      Recomp: 'Recomposición',
    },
    phases: {
      Cut: 'Definición',
      Bulk: 'Volumen',
      Maintenance: 'Mantenimiento',
      'Not started yet': 'Sin empezar',
    },
    home: {
      welcome: (firstName) => `Hola de nuevo, ${firstName}`,
      coachMessage: 'Mensaje de tu coach',
      waiting: 'Tu coach tiene tu check-in y te responderá aquí.',
      progress: 'Progreso',
      starting: 'Inicio',
      current: 'Ahora',
      totalChange: 'Cambio total',
      latestWeighIn: 'Último pesaje',
      sinceLast: (kg) => `${kg} kg desde el último check-in`,
      firstCheckIn: 'Este es tu primer check-in.',
      noneYet: 'Aún no hay check-ins. El primero aparecerá aquí.',
      weightTrend: 'Evolución del peso',
      needTwo: 'Tu evolución aparece después de dos check-ins.',
      dailyTargets: 'Objetivos diarios',
      total: 'Total',
      lastUpdated: (date) => `Última actualización: ${date}`,
      recent: 'Check-ins recientes',
      submit: 'Nuevo check-in',
      startTitle: 'Empieza a seguir tu progreso',
      startBody: 'Envía tu primer check-in para ver aquí tus datos.',
      startButton: 'Enviar mi primer check-in',
      sleep: 'Sueño',
      fatigue: 'Fatiga',
      edit: 'Editar',
    },
    form: {
      title: 'Check-in semanal',
      prefilled: 'Rellenado con tu último check-in. Cambia lo que sea distinto.',
      firstTime: 'Rellena tus datos de esta semana.',
      editTitle: 'Editar check-in',
      editIntro: (date) => `Tu check-in del ${date}`,
      back: 'Volver',
      reflection: '¿Cómo fue de verdad la semana?',
      reflectionHint: 'Entrenamiento, comida, sueño, energía y todo lo que se cruzó por medio. Con tus palabras.',
      reflectionHintNoFood: 'Entrenamiento, sueño, energía y todo lo que se cruzó por medio. Con tus palabras.',
      reflectionExample: 'p. ej. Entrené bien, hice todas las sesiones. Lunes y martes dormí mal por una entrega, luego me recuperé. Algo de estrés al final de la semana.',
      body: 'Cuerpo',
      weight: 'Peso (kg)',
      nutrition: 'Nutrición',
      nutritionHint: 'Tu media diaria de esta semana.',
      protein: 'Proteína',
      carbs: 'Carbohidratos',
      fats: 'Grasas',
      wellbeing: 'Cómo te sentiste',
      wellbeingHint: 'En toda la semana.',
      sleep: 'Calidad del sueño',
      sleepScale: '1 = muy mala, 10 = perfecta',
      fatigue: 'Fatiga',
      fatigueScale: '1 = con energía, 10 = agotamiento',
      cycle: 'Mi ciclo puede afectar a mi peso esta semana',
      cycleHint: 'Márcalo si los cambios hormonales pueden notarse en la báscula.',
      send: 'Enviar check-in',
      sending: 'Enviando…',
      save: 'Guardar cambios',
      saving: 'Guardando…',
      cancel: 'Cancelar',
    },
    scores: {
      stress: {
        label: 'Estrés',
        scale: '1 = calma, 10 = no puedo más',
      },
      training: {
        label: 'Calidad del entrenamiento',
        scale: '1 = muy mala, 10 = las mejores sesiones',
      },
      hunger: {
        label: 'Hambre',
        scale: '1 = nunca, 10 = siempre',
      },
      digestion: {
        label: 'Digestión',
        scale: '1 = muy mala, 10 = sin molestias',
      },
      breathing: {
        label: 'Ejercicios de respiración',
        scale: 'Días esta semana, de 0 a 7',
      },
      hrv: {
        label: 'HRV (ms)',
        scale: 'Media semanal de tu reloj o pulsera',
      },
    },
    errors: {
      check: 'Aún no se ha enviado. Revisa los campos en rojo.',
      range: (min, max) => `Escribe un número del ${min} al ${max}.`,
      reflectionShort: (min) => `Escribe al menos ${min} caracteres, para que tu coach sepa cómo fue.`,
      reflectionLong: (max) => `Que no pase de ${max} caracteres.`,
      failed: 'Algo ha fallado. Inténtalo de nuevo.',
      notFound: 'No se encontró el check-in.',
      locked: 'Tu coach ya ha revisado este check-in, así que ya no se puede cambiar.',
    },
  },
}
