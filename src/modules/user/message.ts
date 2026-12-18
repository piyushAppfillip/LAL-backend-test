export const USER_SUCCESS_MESSAGES = {
  ONBOARDING_COMPLETE: {
    en: 'User onboarding completed successfully.',
    fr: "L'intégration de l'utilisateur a été complétée avec succès.",
    es: 'La incorporación del usuario se completó con éxito.',
    ar: 'اكتمل إعداد المستخدم بنجاح',
  },
  IMAGES_UPLOADED: {
    en: 'User images uploaded successfully.',
    fr: "Les images de l'utilisateur ont été téléchargées avec succès.",
    es: 'Las imágenes del usuario se han subido correctamente.',
    ar: 'تم تحميل صور المستخدم بنجاح',
  },
  USER_DETAILS_RETRIEVED: {
    en: 'User details retrieved successfully.',
    fr: "Les détails de l'utilisateur ont été récupérés avec succès.",
    es: 'Los detalles del usuario se recuperaron con éxito.',
    ar: 'تم استرجاع تفاصيل المستخدم بنجاح',
  },
  SIMILAR_USERS_RETRIEVED: {
    en: 'Users with similar faces retrieved successfully.',
    fr: 'Les utilisateurs ayant des visages similaires ont été récupérés avec succès.',
    es: 'Los usuarios con rostros similares se recuperaron con éxito.',
    ar: 'تم استرجاع المستخدمين ذوي الوجوه المتشابهة بنجاح',
  },
  USER_VERIFIED: {
    en: 'User verified successfully.',
    fr: "L'utilisateur a été vérifié avec succès.",
    es: 'El usuario fue verificado con éxito.',
    ar: 'تم التحقق من المستخدم بنجاح',
  },
  USER_HISTORY_FETCHED: {
    en: 'User history fetched successfully.',
    fr: 'Historique utilisateur récupéré avec succès.',
    es: 'Historial de usuario obtenido con éxito.',
    ar: 'تم جلب سجل المستخدم بنجاح.',
  },
  OTP_SENT_TO_DELETE_PROFILE: {
    en: 'An OTP has been sent to your email to delete your profile.',
    fr: 'Un code OTP a été envoyé à votre adresse e-mail pour supprimer votre profil.',
    es: 'Se ha enviado un OTP a su correo electrónico para eliminar su perfil.',
    ar: 'تم إرسال رمز OTP إلى بريدك الإلكتروني لحذف ملفك الشخصي',
  },
  USER_PROFILE_DELETED: {
    en: 'User profile deleted successfully.',
    fr: "Le profil de l'utilisateur a été supprimé avec succès.",
    es: 'El perfil del usuario fue eliminado con éxito.',
    ar: 'تم حذف ملف المستخدم بنجاح',
  },
  USER_DETAILS_UPDATED: {
    en: 'User details updated successfully.',
    fr: "Les détails de l'utilisateur ont été mis à jour avec succès.",
    es: 'Los detalles del usuario se actualizaron con éxito.',
    ar: 'تم تحديث تفاصيل المستخدم بنجاح.',
  },
  USER_EMAIL_UPDATED: {
    en: 'User email updated successfully.',
    fr: "L'adresse e-mail de l'utilisateur a été mise à jour avec succès.",
    es: 'El correo electrónico del usuario se actualizó con éxito.',
    ar: 'تم تحديث البريد الإلكتروني للمستخدم بنجاح.',
  },
  PASSWORD_CHANGED: {
    en: 'Password changed successfully.',
    fr: 'Mot de passe modifié avec succès.',
    es: 'Contraseña cambiada con éxito.',
    ar: 'تم تغيير كلمة المرور بنجاح.',
  },
  IMAGE_DELETED: {
    en: 'Image deleted successfully.',
    fr: 'Image supprimée avec succès.',
    es: 'Imagen eliminada con éxito.',
    ar: 'تم حذف الصورة بنجاح.',
  },
  NOTIFICATION_SETTINGS_UPDATED: {
    en: 'Notification settings updated successfully.',
    fr: 'Paramètres de notification mis à jour avec succès.',
    es: 'Configuración de notificaciones actualizada con éxito.',
    ar: 'تم تحديث إعدادات الإشعارات بنجاح.',
  },
  PREFERRED_LANGUAGE_UPDATED: {
    en: 'Preferred language updated successfully.',
    fr: 'La langue préférée a été mise à jour avec succès.',
    es: 'El idioma preferido se actualizó con éxito.',
    ar: 'تم تحديث اللغة المفضلة بنجاح.',
  },
  LOCATION_UPDATED: {
    en: 'Location updated successfully.',
    fr: 'Position mise à jour avec succès.',
    es: 'Ubicación actualizada con éxito.',
    ar: 'تم تحديث الموقع بنجاح.',
  },
};

export const USER_ERROR_MESSAGES = {
  USER_NOT_FOUND: {
    en: 'User not found',
    fr: 'Utilisateur non trouvé',
    es: 'Usuario no encontrado',
    ar: 'المستخدم غير موجود',
  },
  NO_FILES_UPLOADED: {
    en: 'No files uploaded',
    fr: 'Aucun fichier téléchargé',
    es: 'No se han subido archivos',
    ar: 'لم يتم تحميل أي ملفات',
  },
  PROFILE_PICTURE_REQUIRED: {
    en: 'Profile picture is required',
    fr: 'La photo de profil est requise',
    es: 'Se requiere foto de perfil',
    ar: 'صورة الملف الشخصي مطلوبة',
  },
  AT_LEAST_ONE_IMAGE_REQUIRED: {
    en: 'At least one image is required',
    fr: 'Au moins une image est requise',
    es: 'Se requiere al menos una imagen',
    ar: 'مطلوب صورة واحدة على الأقل',
  },
  ACCOUNT_SUSPENDED: {
    en: 'Your account is suspended',
    fr: 'Votre compte est suspendu',
    es: 'Tu cuenta está suspendida',
    ar: 'تم تعليق حسابك',
  },
  NO_VERIFICATION_IMAGE_UPLOADED: {
    en: 'No verification image uploaded',
    fr: 'Aucune image de vérification téléchargée',
    es: 'No se ha subido ninguna imagen de verificación',
    ar: 'لم يتم تحميل أي صورة للتحقق',
  },
  USER_VERIFICATION_FAILED: {
    en: 'User verification failed',
    fr: "La vérification de l'utilisateur a échoué",
    es: 'La verificación del usuario falló',
    ar: 'فشل التحقق من المستخدم',
  },
  IMAGE_PROCESSING_FAILED: {
    en: 'AWS Rekognition cannot process one of the images. Make sure it is a valid PNG/JPG/JPEG with a clear face.',
    fr: "AWS Rekognition ne peut pas traiter l'une des images. Assurez-vous qu'il s'agit d'un JPEG/PNG valide avec un visage clair.",
    es: 'AWS Rekognition no puede procesar una de las imágenes. Asegúrate de que sea un JPEG/PNG válido con un rostro claro.',
    ar: 'لا يمكن لـ AWS Rekognition معالجة إحدى الصور. تأكد من أنها JPEG/PNG صالحة وبها وجه واضح.',
  },
  NO_FACE_DETECTED: {
    en: 'No face detected in the image',
    fr: "Aucun visage n'a été détecté dans l'image",
    es: 'No se detectó ningún rostro en la imagen',
    ar: 'لم يتم اكتشاف أي وجه في الصورة',
  },
  NO_FACE_DETECTED_IN_PROFILE_IMAGE: {
    en: 'No face detected in the profile image',
    fr: "Aucun visage n'a été détecté dans l'image de profil",
    es: 'No se detectó ningún rostro en la imagen de perfil',
    ar: 'لم يتم اكتشاف أي وجه في صورة الملف الشخصي',
  },
  INVALID_CREDENTIALS: {
    en: 'Invalid credentials',
    fr: 'Identifiants invalides',
    es: 'Credenciales inválidas',
    ar: 'بيانات اعتماد غير صالحة',
  },
  NEW_PASSWORD_SAME_AS_OLD: {
    en: 'New password cannot be the same as the old password',
    fr: 'Le nouveau mot de passe ne peut pas être le même que l’ancien',
    es: 'La nueva contraseña no puede ser igual a la antigua',
    ar: 'لا يمكن أن تكون كلمة المرور الجديدة هي نفسها القديمة',
  },
  EMAIL_ALREADY_TAKEN: {
    en: 'Email is already taken',
    fr: 'Cette adresse e-mail est déjà utilisée',
    es: 'El correo electrónico ya está en uso',
    ar: 'البريد الإلكتروني مستخدم بالفعل',
  },
  CANNOT_DELETE_ACTIVE_SUBSCRIPTION: {
    en: 'You cannot delete your account while an active subscription exists.',
    fr: "Vous ne pouvez pas supprimer votre compte tant qu'un abonnement actif existe.",
    es: 'No puedes eliminar tu cuenta mientras exista una suscripción activa.',
    ar: 'لا يمكنك حذف حسابك طالما يوجد اشتراك نشط.',
  },
};

export const USER_NOTIFICATIONS = {
  PROFILE_VIEWED_NOTIFICATION: {
    BODY: {
      en: 'viewed your profile.',
      fr: 'a consulté votre profil.',
      es: 'vio tu perfil.',
      ar: 'شاهد ملفك الشخصي.',
    },
  },
};
