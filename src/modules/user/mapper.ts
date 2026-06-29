import { GenderEnum } from '@/constants';
import { BodyTypeEnum, ChildrenEnum, RelationshipStatusEnum } from '../user-profile/enums';

export const transformUserResponse = (result: any, includePasswordHash: boolean = false) => {
  return {
    id: result.userId,
    email: result.email,
    fullName: result.fullName,
    ...(includePasswordHash && { passwordHash: result.passwordHash }),
    country: result.country,
    state: result.state,
    city: result.city,
    authType: result.authType,
    isVerified: result.isVerified,
    isOnboarded: result.isOnboarded,
    isWaitListed: result.isOnboarded ? true : false,
    isSuspended: result.isSuspended,
    isProfileViewNotificationEnabled: result.isProfileViewNotificationEnabled,
    isLikeNotificationEnabled: result.isLikeNotificationEnabled,
    isMatchNotificationEnabled: result.isMatchNotificationEnabled,
    isMessageNotificationEnabled: result.isMessageNotificationEnabled,
    isSubscriptionNotificationEnabled: result.isSubscriptionNotificationEnabled,

    profile:
      result.bio === null
        ? null
        : {
            bio: result.bio,
            dateOfBirth: result.dateOfBirth,
            occupation: result.occupation,
            ...(result.gender !== GenderEnum.PREFER_NOT_TO_SAY && { gender: result.gender }),
          },

    personalDetail:
      result.height === null
        ? null
        : {
            height: result.height,
            unit: result.unit,
            ...(result.bodyType !== BodyTypeEnum.SKIP_FOR_NOW && { bodyType: result.bodyType }),
            ...(result.relationshipStatus !== RelationshipStatusEnum.SKIP_FOR_NOW && {
              relationshipStatus: result.relationshipStatus,
            }),
            ...(result.childrenPreference !== ChildrenEnum.SKIP_FOR_NOW && {
              childrenPreference: result.childrenPreference,
            }),
          },

    interests: result.interests?.length ? result.interests : null,
    languages: result.languages?.length ? result.languages : null,

    lifestylePreference:
      result.smoking === null
        ? null
        : {
            smoking: result.smoking,
            politicalViews: result.politicalViews,
            diet: result.diet,
            workoutRoutine: result.workoutRoutine,
          },

    datingPreference:
      result.minAge === null
        ? null
        : {
            minAge: result.minAge,
            maxAge: result.maxAge,
            interestedIn: result.interestedIn,
            lookingFor: result.lookingFor,
          },

    prompts: result.prompts?.length ? result.prompts : null,

    photos: result.photos?.length ? result.photos : null,
    totalUnreadMessages: Number(result.totalUnreadMessages) || 0,
    hasUnreadNotifications: Boolean(result.hasUnreadNotifications) || false,
    hasFreeTrial: result.hasFreeTrial,
    isFreeTrialTaken: result.isFreeTrialTaken,
    isFreeTrialModalShown: result.isFreeTrialModalShown,
    hasSubscription: result.hasSubscription,
    subscriptionStatus: result.subscriptionStatus,
    subscriptionValidUntil: result.billingCycleEnd,
  };
};
