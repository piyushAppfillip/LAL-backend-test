export const REACTION_SUCCESS_MESSAGES = {
  SAVE_LIKE: {
    en: 'Like saved successfully.',
    fr: 'Like enregistré avec succès.',
    es: 'Like guardado con éxito.',
    ar: 'تم حفظ الإعجاب بنجاح.',
  },
  SAVE_DISLIKE: {
    en: 'Dislike saved successfully.',
    fr: 'Dislike enregistré avec succès.',
    es: 'Dislike guardado con éxito.',
    ar: 'تم حفظ عدم الإعجاب بنجاح.',
  },
  SAVE_UNLIKE: {
    en: 'Like removed successfully.',
    fr: 'Like supprimé avec succès.',
    es: 'Like eliminado con éxito.',
    ar: 'تمت إزالة الإعجاب بنجاح.',
  },
};

export const REACTION_ERROR_MESSAGES = {
  ALREADY_LIKED: {
    en: 'You have already liked this profile.',
    fr: 'Vous avez déjà aimé ce profil.',
    es: 'Ya has dado like a este perfil.',
    ar: 'لقد أعجبت بهذا الملف الشخصي بالفعل.',
  },

  ALREADY_DISLIKED: {
    en: 'You have already disliked this profile.',
    fr: 'Vous avez déjà marqué ce profil comme « non aimé ».',
    es: 'Ya has dado dislike a este perfil.',
    ar: 'لقد قمت بعدم الإعجاب بهذا الملف الشخصي بالفعل.',
  },
  USER_REMOVED_BY_YOU: {
    en: 'You have removed this user.',
    fr: 'Vous avez supprimé cet utilisateur.',
    es: 'Has eliminado a este usuario.',
    ar: 'لقد قمت بإزالة هذا المستخدم.',
  },

  USER_REMOVED_YOU: {
    en: 'This user has removed you.',
    fr: 'Cet utilisateur vous a supprimé.',
    es: 'Este usuario te ha eliminado.',
    ar: 'قام هذا المستخدم بإزالتك.',
  },
};

export const REACTION_NOTIFICATION_MESSAGES = {
  LIKED_PROFILE: {
    BODY: {
      en: 'liked your profile.',
      fr: 'a aimé votre profil.',
      es: 'le gustó tu perfil.',
      ar: 'أعجب بملفك الشخصي.',
    },
  },
  MATCH: {
    TITLE: {
      en: `It's a Match!`,
      fr: `C'est un match !`,
      es: `¡Es un match!`,
      ar: `إنه تطابق!`,
    },
    BODY: {
      PART_1: {
        en: `You and`,
        fr: `Vous et`,
        es: `Tú y`,
        ar: `أنت و`,
      },
      PART_2: {
        en: `just matched`,
        fr: `venez de matcher`,
        es: `acaban de hacer match`,
        ar: `تطابقتما للتو`,
      },
    },
  },
};
