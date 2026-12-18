export const FRIENDS_SUCCESS_MESSAGES = {
  PROFILE_FETCHED: {
    en: 'Friends profile fetched successfully.',
    fr: 'Profil amis récupéré avec succès.',
    es: 'Perfil de amigos obtenido con éxito.',
    ar: 'تم جلب ملف الأصدقاء بنجاح.',
  },
  PROFILE_UPDATED: {
    en: 'Friends profile updated successfully.',
    fr: 'Profil amis mis à jour avec succès.',
    es: 'Perfil de amigos actualizado con éxito.',
    ar: 'تم تحديث ملف الأصدقاء بنجاح.',
  },
  FEED_FETCHED: {
    en: 'People fetched successfully.',
    fr: 'Personnes récupérées avec succès.',
    es: 'Personas obtenidas con éxito.',
    ar: 'تم جلب الأشخاص بنجاح.',
  },
  HELLO_SENT: {
    en: 'Hello sent successfully.',
    fr: 'Bonjour envoyé avec succès.',
    es: 'Saludo enviado con éxito.',
    ar: 'تم إرسال التحية بنجاح.',
  },
  REQUESTS_FETCHED: {
    en: 'Hellos fetched successfully.',
    fr: 'Bonjours récupérés avec succès.',
    es: 'Saludos obtenidos con éxito.',
    ar: 'تم جلب التحيات بنجاح.',
  },
  REQUEST_ACCEPTED: {
    en: 'Hello accepted. You are now friends.',
    fr: 'Bonjour accepté. Vous êtes maintenant amis.',
    es: 'Saludo aceptado. Ahora son amigos.',
    ar: 'تم قبول التحية. أنتما الآن صديقان.',
  },
  REQUEST_DECLINED: {
    en: 'Hello declined.',
    fr: 'Bonjour refusé.',
    es: 'Saludo rechazado.',
    ar: 'تم رفض التحية.',
  },
  FRIENDS_FETCHED: {
    en: 'Friends fetched successfully.',
    fr: 'Amis récupérés avec succès.',
    es: 'Amigos obtenidos con éxito.',
    ar: 'تم جلب الأصدقاء بنجاح.',
  },
  HELLOS_LEFT_FETCHED: {
    en: 'Hellos left fetched successfully.',
    fr: 'Bonjours restants récupérés avec succès.',
    es: 'Saludos restantes obtenidos con éxito.',
    ar: 'تم جلب عدد التحيات المتبقية بنجاح.',
  },
};

export const FRIENDS_ERROR_MESSAGES = {
  CANNOT_HELLO_YOURSELF: {
    en: 'You cannot say hi to yourself.',
    fr: 'Vous ne pouvez pas vous dire bonjour à vous-même.',
    es: 'No puedes saludarte a ti mismo.',
    ar: 'لا يمكنك إلقاء التحية على نفسك.',
  },
  USER_NOT_FOUND: {
    en: 'User not found.',
    fr: 'Utilisateur introuvable.',
    es: 'Usuario no encontrado.',
    ar: 'المستخدم غير موجود.',
  },
  USER_UNAVAILABLE: {
    en: 'This user is not available.',
    fr: "Cet utilisateur n'est pas disponible.",
    es: 'Este usuario no está disponible.',
    ar: 'هذا المستخدم غير متاح.',
  },
  ALREADY_SAID_HI: {
    en: 'You have already said hi to this user.',
    fr: 'Vous avez déjà dit bonjour à cet utilisateur.',
    es: 'Ya has saludado a este usuario.',
    ar: 'لقد ألقيت التحية على هذا المستخدم بالفعل.',
  },
  ALREADY_FRIENDS: {
    en: 'You are already friends.',
    fr: 'Vous êtes déjà amis.',
    es: 'Ya son amigos.',
    ar: 'أنتما صديقان بالفعل.',
  },
  HELLO_LIMIT: {
    en: "You've used your 5 hellos for today",
    fr: 'Vous avez utilisé vos 5 bonjours du jour',
    es: 'Has usado tus 5 saludos de hoy',
    ar: 'لقد استخدمت تحياتك الخمس لهذا اليوم',
  },
  REQUEST_NOT_FOUND: {
    en: 'Hello not found.',
    fr: 'Bonjour introuvable.',
    es: 'Saludo no encontrado.',
    ar: 'التحية غير موجودة.',
  },
  ONLY_RECEIVER: {
    en: 'Only the person who received this hello can respond to it.',
    fr: 'Seule la personne qui a reçu ce bonjour peut y répondre.',
    es: 'Solo quien recibió este saludo puede responderlo.',
    ar: 'فقط الشخص الذي تلقى هذه التحية يمكنه الرد عليها.',
  },
  ALREADY_RESPONDED: {
    en: 'This hello has already been answered.',
    fr: 'Ce bonjour a déjà reçu une réponse.',
    es: 'Este saludo ya fue respondido.',
    ar: 'تم الرد على هذه التحية بالفعل.',
  },
  VERIFIED_PHOTO_REQUIRED: {
    en: 'Verify your photo to find friends who look like you.',
    fr: 'Vérifiez votre photo pour trouver des amis qui vous ressemblent.',
    es: 'Verifica tu foto para encontrar amigos que se parezcan a ti.',
    ar: 'وثّق صورتك للعثور على أصدقاء يشبهونك.',
  },
  INVALID_BOX: {
    en: 'box must be in or out.',
    fr: 'box doit être in ou out.',
    es: 'box debe ser in u out.',
    ar: 'يجب أن تكون قيمة box هي in أو out.',
  },
};

export const FRIENDS_NOTIFICATION_MESSAGES = {
  FRIEND_REQUEST: {
    BODY: {
      en: 'said hi 👋',
      fr: 'vous a dit bonjour 👋',
      es: 'te saludó 👋',
      ar: 'ألقى عليك التحية 👋',
    },
  },
  FRIEND_ACCEPTED: {
    BODY: {
      en: 'accepted your hello. Say something!',
      fr: 'a accepté votre bonjour. Dites quelque chose !',
      es: 'aceptó tu saludo. ¡Di algo!',
      ar: 'قبل تحيتك. قل شيئًا!',
    },
  },
};
