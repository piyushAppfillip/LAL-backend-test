export const PLANS_SUCCESS_MESSAGES = {
  FETCHED: {
    en: 'Plans fetched successfully.',
    fr: 'Plans récupérés avec succès.',
    es: 'Planes obtenidos con éxito.',
    ar: 'تم جلب الخطط بنجاح.',
  },
  PLAN_FETCHED: {
    en: 'Plan fetched successfully.',
    fr: 'Plan récupéré avec succès.',
    es: 'Plan obtenido con éxito.',
    ar: 'تم جلب الخطة بنجاح.',
  },
  CREATED: {
    en: 'Your plan is live.',
    fr: 'Votre plan est en ligne.',
    es: 'Tu plan está publicado.',
    ar: 'خطتك منشورة الآن.',
  },
  JOINED: {
    en: 'You joined the plan.',
    fr: 'Vous avez rejoint le plan.',
    es: 'Te uniste al plan.',
    ar: 'لقد انضممت إلى الخطة.',
  },
  LEFT: {
    en: 'You left the plan.',
    fr: 'Vous avez quitté le plan.',
    es: 'Saliste del plan.',
    ar: 'لقد غادرت الخطة.',
  },
  CANCELLED: {
    en: 'Plan cancelled.',
    fr: 'Plan annulé.',
    es: 'Plan cancelado.',
    ar: 'تم إلغاء الخطة.',
  },
  HIDDEN: {
    en: 'Plan hidden.',
    fr: 'Plan masqué.',
    es: 'Plan oculto.',
    ar: 'تم إخفاء الخطة.',
  },
  MESSAGES_FETCHED: {
    en: 'Messages fetched successfully.',
    fr: 'Messages récupérés avec succès.',
    es: 'Mensajes obtenidos con éxito.',
    ar: 'تم جلب الرسائل بنجاح.',
  },
  MESSAGE_SENT: {
    en: 'Message sent successfully.',
    fr: 'Message envoyé avec succès.',
    es: 'Mensaje enviado con éxito.',
    ar: 'تم إرسال الرسالة بنجاح.',
  },
};

export const PLANS_ERROR_MESSAGES = {
  NOT_FOUND: {
    en: 'Plan not found.',
    fr: 'Plan introuvable.',
    es: 'Plan no encontrado.',
    ar: 'الخطة غير موجودة.',
  },
  PLAN_LIMIT: {
    en: 'You can create 1 plan per week. Upgrade to create more.',
    fr: 'Vous pouvez créer 1 plan par semaine. Passez à la version premium pour en créer plus.',
    es: 'Puedes crear 1 plan por semana. Mejora tu plan para crear más.',
    ar: 'يمكنك إنشاء خطة واحدة في الأسبوع. قم بالترقية لإنشاء المزيد.',
  },
  INVALID_START: {
    en: 'The plan must start in the future and within 30 days.',
    fr: 'Le plan doit commencer dans le futur et dans les 30 jours.',
    es: 'El plan debe empezar en el futuro y dentro de 30 días.',
    ar: 'يجب أن تبدأ الخطة في المستقبل وخلال 30 يومًا.',
  },
  PLAN_FULL: {
    en: 'This plan is full.',
    fr: 'Ce plan est complet.',
    es: 'Este plan está lleno.',
    ar: 'هذه الخطة ممتلئة.',
  },
  PLAN_CANCELLED: {
    en: 'This plan was cancelled.',
    fr: 'Ce plan a été annulé.',
    es: 'Este plan fue cancelado.',
    ar: 'تم إلغاء هذه الخطة.',
  },
  PLAN_ENDED: {
    en: 'This plan has already happened.',
    fr: 'Ce plan a déjà eu lieu.',
    es: 'Este plan ya pasó.',
    ar: 'هذه الخطة انتهت بالفعل.',
  },
  OWN_PLAN: {
    en: 'This is your plan.',
    fr: "C'est votre plan.",
    es: 'Este es tu plan.',
    ar: 'هذه خطتك.',
  },
  ALREADY_JOINED: {
    en: 'You are already in this plan.',
    fr: 'Vous participez déjà à ce plan.',
    es: 'Ya estás en este plan.',
    ar: 'أنت بالفعل في هذه الخطة.',
  },
  NOT_A_MEMBER: {
    en: 'You are not in this plan.',
    fr: 'Vous ne participez pas à ce plan.',
    es: 'No estás en este plan.',
    ar: 'أنت لست في هذه الخطة.',
  },
  HOST_CANNOT_LEAVE: {
    en: 'The host cannot leave. Cancel the plan instead.',
    fr: "L'hôte ne peut pas quitter. Annulez plutôt le plan.",
    es: 'El anfitrión no puede salir. Cancela el plan en su lugar.',
    ar: 'لا يمكن للمضيف المغادرة. قم بإلغاء الخطة بدلاً من ذلك.',
  },
  ONLY_HOST: {
    en: 'Only the host can cancel this plan.',
    fr: "Seul l'hôte peut annuler ce plan.",
    es: 'Solo el anfitrión puede cancelar este plan.',
    ar: 'فقط المضيف يمكنه إلغاء هذه الخطة.',
  },
};

/* ***** System lines stored in plan_messages (one text for everyone, so not localized). ***** */
export const PLAN_SYSTEM_MESSAGES = {
  LIVE: 'Your plan is live',
  JOINED: (name: string) => `${name} joined`,
  LEFT: (name: string) => `${name} left`,
};

export const PLANS_NOTIFICATION_MESSAGES = {
  PLAN_JOINED: {
    BODY: {
      en: 'joined your plan',
      fr: 'a rejoint votre plan',
      es: 'se unió a tu plan',
      ar: 'انضم إلى خطتك',
    },
  },
  PLAN_CANCELLED: {
    TITLE: {
      en: 'Plan cancelled',
      fr: 'Plan annulé',
      es: 'Plan cancelado',
      ar: 'تم إلغاء الخطة',
    },
    BODY: {
      en: 'cancelled a plan you joined',
      fr: 'a annulé un plan que vous avez rejoint',
      es: 'canceló un plan al que te uniste',
      ar: 'ألغى خطة انضممت إليها',
    },
  },
};
