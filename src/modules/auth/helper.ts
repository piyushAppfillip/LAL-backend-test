import { DeepPartial, EntityManager } from 'typeorm';
import { AppleAuthService } from '@/clients/apple';
import { GoogleAuthService, isOurGoogleToken } from '@/clients/google';
import { userService } from '@/modules/user/service';
import { AuthType, Role, SocialProvider } from './enums';
import { JwtUtil, OtpUtil, PasswordUtil, MessageUtil } from '@/utils';
import { BadRequestException, NotFoundException } from '@/exceptions';
import { OtpAction, PreferredLanguage, sanitizeUser } from '@/constants';
import { notificationTokenService } from '../user/notification-tokens/service';
import {
  SignupDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  LoginDto,
  CompleteSignupDto,
  LogoutDto,
  LoginCodeDto,
  VerifyLoginCodeDto,
} from './dto';
import {
  FORGOT_PASSWORD_ERROR_MESSAGES,
  LOGIN_ERROR_MESSAGES,
  RESET_PASSWORD_ERROR_MESSAGES,
  SIGNUP_ERROR_MESSAGES,
} from './message';
import { AppDataSource } from '@/config/data-source';

export interface AuthResponse {
  user: any;
  token: string;
}

export interface EmailResponse {
  email: string;
}

/*
 * ============================================================================
 * SIGNUP SERVICE
 * ============================================================================
 */
export class SignupService {
  /*   --------------------------------------------------------------------------
   *  PUBLIC METHODS - Signup
   *  --------------------------------------------------------------------------
   */
  async initiateSignup(data: SignupDto, languageCode: string): Promise<EmailResponse> {
    const { email } = data;

    await this.validateEmailNotRegistered(email, languageCode);

    await OtpUtil.send(email, OtpAction.Signup, languageCode);

    return { email };
  }

  async completeSignup(data: CompleteSignupDto, languageCode: string): Promise<AuthResponse> {
    const { fullName, email, password, fcmToken, otp } = data;

    await this.validateEmailNotRegistered(email, languageCode);
    await this.verifyOtp(email, otp, languageCode);

    const passwordHash = await PasswordUtil.hashPassword(password);

    const user = await userService.saveUser({
      email,
      fullName,
      passwordHash,
      role: { id: 2 } as DeepPartial<any>,
      authType: AuthType.Email,
      preferredLang: languageCode as PreferredLanguage,
    });

    if (fcmToken) await notificationTokenService.updateToken(user.id, fcmToken);

    const token = JwtUtil.generateToken(
      {
        id: user.id,
        name: user.fullName,
        email: user.email,
        isMatchNotificationEnabled: user.isProfileViewNotificationEnabled,
        isProfileViewNotificationEnabled: user.isProfileViewNotificationEnabled,
      },
      Role.User,
    );

    return {
      user: sanitizeUser(user),
      token,
    };
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Validations
   *  --------------------------------------------------------------------------
   */
  private async validateEmailNotRegistered(email: string, languageCode: string): Promise<void> {
    const existingUser = await userService.getUserByEmail(email);

    if (existingUser) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          SIGNUP_ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED,
          languageCode,
        ),
      );
    }
  }

  private async verifyOtp(email: string, otp: number, languageCode: string): Promise<void> {
    await OtpUtil.verify({
      email,
      action: OtpAction.Signup,
      otp,
      languageCode,
    });
  }
}

/*
 * ============================================================================
 * LOGIN
 * ============================================================================
 */

export interface ILoginStrategy {
  login(data: any, languageCode: string): Promise<AuthResponse>;
}

/*
 * ============================================================================
 * LOGIN STRATEGIES
 * ============================================================================
 */

class EmailLoginStrategy implements ILoginStrategy {
  async login(
    data: { email: string; password: string; fcmToken: string; role: string },
    languageCode: string,
  ): Promise<AuthResponse> {
    const { email, password, fcmToken, role } = data;

    const userDetails = await userService.getActiveUserByEmailAndRole(email, role);

    if (!userDetails) {
      throw new NotFoundException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );
    }

    this.validateAccountStatus(userDetails, languageCode);
    await this.validatePassword(password, userDetails.passwordHash, languageCode);

    await this.executeTransaction(async (manager) => {
      if (fcmToken) {
        await notificationTokenService.updateToken(userDetails.id, fcmToken, manager);
      }

      await userService.updatePreferredLangById(userDetails.id, languageCode, manager);
    });

    const token = JwtUtil.generateToken(
      {
        id: userDetails.id,
        name: userDetails.fullName,
        email: userDetails.email,
        isMatchNotificationEnabled: userDetails.isProfileViewNotificationEnabled,
        isProfileViewNotificationEnabled: userDetails.isProfileViewNotificationEnabled,
      },
      role,
    );

    return {
      user: sanitizeUser(userDetails),
      token,
    };
  }

  private validateAccountStatus(user: any, languageCode: string): void {
    if (user.isSuspended) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.ACCOUNT_SUSPENDED, languageCode),
      );
    }
  }

  private async validatePassword(
    password: string,
    passwordHash: string,
    languageCode: string,
  ): Promise<void> {
    if (!passwordHash)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );

    const isPasswordValid = await PasswordUtil.comparePassword(password, passwordHash);

    if (!isPasswordValid) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );
    }
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Transactional Helper
   *  --------------------------------------------------------------------------
   */

  private async executeTransaction<T>(
    callback: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const result = await callback(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

class GoogleLoginStrategy implements ILoginStrategy {
  async login(
    data: { idToken: string; fcmToken: string },
    languageCode: string,
  ): Promise<AuthResponse> {
    const { idToken, fcmToken } = data;

    const googleUserData = await this.verifyGoogleToken(idToken, languageCode);
    const user = await this.getOrCreateUser(googleUserData, languageCode);

    await this.executeTransaction(async (manager) => {
      if (fcmToken) {
        await notificationTokenService.updateToken(user.id, fcmToken, manager);
      }

      await userService.updatePreferredLangById(user.id, languageCode, manager);
    });

    const token = JwtUtil.generateToken(
      {
        id: user.id,
        name: user.fullName,
        email: user.email,
        isMatchNotificationEnabled: user.isProfileViewNotificationEnabled,
        isProfileViewNotificationEnabled: user.isProfileViewNotificationEnabled,
      },
      Role.User,
    );

    return {
      user: sanitizeUser(user),
      token,
    };
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Validations
   *  --------------------------------------------------------------------------
   */
  private async verifyGoogleToken(idToken: string, languageCode: string): Promise<any> {
    const response = await GoogleAuthService.verifyToken(idToken);

    if (response.status === 400 || !isOurGoogleToken(response.data)) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );
    }

    return response.data;
  }

  private async getOrCreateUser(googleUserData: any, languageCode: string): Promise<any> {
    const { email, given_name, family_name, name } = googleUserData;

    const savedEmail = email?.toLowerCase();

    const existingUser = await userService.getActiveUserByEmailAndRole(savedEmail, Role.User);

    if (existingUser) {
      this.validateAccountStatus(existingUser, languageCode);

      return existingUser;
    }

    return userService.saveUser({
      email: savedEmail,
      fullName: [given_name, family_name].filter(Boolean).join(' ') || name || savedEmail.split('@')[0],
      authType: AuthType.Social,
      role: { id: 2 } as DeepPartial<any>,
    });
  }

  private validateAccountStatus(user: any, languageCode: string): void {
    if (user.isSuspended) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.ACCOUNT_SUSPENDED, languageCode),
      );
    }
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Transactional Helper
   *  --------------------------------------------------------------------------
   */

  private async executeTransaction<T>(
    callback: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const result = await callback(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

class AppleLoginStrategy implements ILoginStrategy {
  async login(
    data: { idToken: string; fcmToken: string; authorizationCode?: string; fullName?: string },
    languageCode: string,
  ): Promise<AuthResponse> {
    const { idToken, fcmToken, authorizationCode, fullName } = data;

    const appleUserData = await this.verifyAppleToken(idToken, languageCode);

    /* ***** Exchange authorization code for refresh_token (only present on first login) ***** */
    const refreshToken = await AppleAuthService.getRefreshToken(authorizationCode ?? '');

    const user = await this.getOrCreateUser(
      { ...appleUserData, fullName, refreshToken },
      languageCode,
    );

    if (fcmToken) await notificationTokenService.updateToken(user.id, fcmToken);

    const token = JwtUtil.generateToken(
      {
        id: user.id,
        name: user.fullName,
        email: user.email,
        isMatchNotificationEnabled: user.isProfileViewNotificationEnabled,
        isProfileViewNotificationEnabled: user.isProfileViewNotificationEnabled,
      },
      Role.User,
    );

    return {
      user: sanitizeUser(user),
      token,
    };
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS
   *  --------------------------------------------------------------------------
   */
  private async verifyAppleToken(code: string, languageCode: string): Promise<any> {
    try {
      return await AppleAuthService.verifyToken(code);
    } catch (error) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );
    }
  }

  private async getOrCreateUser(
    appleUserData: { sub: string; email?: string; refreshToken?: string; fullName?: string },
    languageCode: string,
  ): Promise<any> {
    const { sub, email, refreshToken, fullName } = appleUserData;

    /* ***** Primary lookup by sub, works on every login including re-installs ***** */
    const existingUser = await userService.getUserByAppleSub(sub);

    if (existingUser) {
      this.validateAccountStatus(existingUser, languageCode);
      return existingUser;
    }

    /* ***** New user, save with sub; email/fullName only present on first authorization ***** */
    return userService.saveUser({
      email: email?.toLowerCase(),
      fullName,
      appleSub: sub,
      appleRefreshToken: refreshToken,
      authType: AuthType.Social,
      role: { id: 2 } as DeepPartial<any>,
    });
  }

  private validateAccountStatus(user: any, languageCode: string): void {
    if (user.isSuspended) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.ACCOUNT_SUSPENDED, languageCode),
      );
    }
  }
}

/*
 * ============================================================================
 * LOGIN SERVICE
 * ============================================================================
 */

export class LoginService {
  private strategies: Map<string, ILoginStrategy>;

  constructor() {
    this.strategies = new Map<string, ILoginStrategy>([
      ['email', new EmailLoginStrategy()],
      [SocialProvider.Google, new GoogleLoginStrategy()],
      [SocialProvider.Apple, new AppleLoginStrategy()],
    ]);
  }

  /*   --------------------------------------------------------------------------
   *  PUBLIC METHODS - Login
   *  --------------------------------------------------------------------------
   */
  async login(data: LoginDto, languageCode: string): Promise<AuthResponse> {
    if (data.provider) {
      const { provider, socialToken, authorizationCode, fullName, fcmToken } = data;
      return this.loginWithSocial(
        { provider, socialToken, authorizationCode, fullName, fcmToken },
        languageCode,
      );
    }

    const { email, password, fcmToken, role } = data;
    return this.loginWithEmail({ email, password, fcmToken, role }, languageCode);
  }

  async logout(userId: string, data: LogoutDto) {
    return notificationTokenService.deleteByTokenAndUserId(userId, data.fcmToken);
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Validations
   *  --------------------------------------------------------------------------
   */
  private async loginWithEmail(
    data: { email: string; password: string; fcmToken: string; role: string },
    languageCode: string,
  ): Promise<AuthResponse> {
    const { email, password, fcmToken, role } = data;
    const strategy = this.strategies.get('email');

    if (!strategy) {
      throw new BadRequestException('Email login strategy not found');
    }

    return strategy.login({ email, password, fcmToken, role }, languageCode);
  }

  private async loginWithSocial(
    data: {
      provider: SocialProvider;
      socialToken: string;
      fcmToken: string;
      authorizationCode?: string;
      fullName?: string;
    },
    languageCode: string,
  ): Promise<AuthResponse> {
    const { provider, fcmToken, socialToken, authorizationCode, fullName } = data;
    const strategy = this.strategies.get(provider);

    if (!strategy) {
      throw new BadRequestException('Unsupported provider');
    }

    return strategy.login(
      { idToken: socialToken, fcmToken, authorizationCode, fullName },
      languageCode,
    );
  }
}

/*
 * ============================================================================
 * LOGIN WITH AN EMAILED CODE (no password)
 * ============================================================================
 */

export class CodeLoginService {
  /* ***** Same answer for known and new emails, so it doesn't reveal who has an account ***** */
  async sendCode({ email }: LoginCodeDto, languageCode: string): Promise<EmailResponse> {
    await OtpUtil.send(email, OtpAction.Login, languageCode);
    return { email };
  }

  /* ***** The code proves the email is theirs: log in, or create the account ***** */
  async login(data: VerifyLoginCodeDto, languageCode: string): Promise<AuthResponse> {
    const { email, otp, fcmToken } = data;

    await OtpUtil.verify({ email, action: OtpAction.Login, otp, languageCode });

    const user = await this.getOrCreateUser(email, languageCode);

    if (user.isSuspended) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.ACCOUNT_SUSPENDED, languageCode),
      );
    }

    if (fcmToken) await notificationTokenService.updateToken(user.id, fcmToken);
    await userService.updatePreferredLangById(user.id, languageCode);

    const token = JwtUtil.generateToken(
      {
        id: user.id,
        name: user.fullName,
        email: user.email,
        isMatchNotificationEnabled: user.isMatchNotificationEnabled,
        isProfileViewNotificationEnabled: user.isProfileViewNotificationEnabled,
      },
      Role.User,
    );

    return { user: sanitizeUser(user), token };
  }

  private async getOrCreateUser(email: string, languageCode: string): Promise<any> {
    const existingUser = await userService.getActiveUserByEmailAndRole(email, Role.User);
    if (existingUser) return existingUser;

    /* ***** The email belongs to an admin: they log in with their password ***** */
    if (await userService.getUserByEmail(email)) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );
    }

    /* ***** The name is asked for in the app's setup, right after this ***** */
    await userService.saveUser({
      email,
      fullName: '',
      role: { id: 2 } as DeepPartial<any>,
      authType: AuthType.Email,
      preferredLang: languageCode as PreferredLanguage,
    });

    return userService.getActiveUserByEmailAndRole(email, Role.User);
  }
}

/*
 * ============================================================================
 * PASSWORD RESET SERVICE
 * ============================================================================
 */

export class PasswordResetService {
  /*   --------------------------------------------------------------------------
   *  PUBLIC METHODS - Password Forgot & Reset
   *  --------------------------------------------------------------------------
   */
  async initiateForgotPassword(
    data: ForgotPasswordDto,
    languageCode: string,
  ): Promise<EmailResponse> {
    const { email } = data;

    await this.validateUserExists(email, languageCode);

    await OtpUtil.send(email, OtpAction.ForgotPassword, languageCode);

    return { email };
  }

  async resetPassword(data: ResetPasswordDto, languageCode: string): Promise<void> {
    const { email, newPassword, otp } = data;

    const user = await this.validateUserExists(email, languageCode);
    await this.validatePasswordNotSame(
      { newPassword, currentPasswordHash: user.passwordHash },
      user.authType,
      languageCode,
    );
    await this.verifyOtp(email, otp, languageCode);

    const passwordHash = await PasswordUtil.hashPassword(newPassword);

    await userService.updateUserPassword(email, passwordHash);
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Validations
   *  --------------------------------------------------------------------------
   */
  private async validateUserExists(email: string, languageCode: string): Promise<any> {
    const user = await userService.getActiveUserByEmail(email);

    if (!user) {
      throw new NotFoundException(
        MessageUtil.getLocalizedMessage(
          FORGOT_PASSWORD_ERROR_MESSAGES.USER_NOT_FOUND,
          languageCode,
        ),
      );
    }

    return user;
  }

  private async validatePasswordNotSame(
    passwords: { newPassword: string; currentPasswordHash: string },
    authType: AuthType,
    languageCode: string,
  ): Promise<void> {
    const { newPassword, currentPasswordHash } = passwords;

    if (!currentPasswordHash && authType === AuthType.Social) return;

    if (!currentPasswordHash)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          RESET_PASSWORD_ERROR_MESSAGES.INVALID_CREDENTIALS,
          languageCode,
        ),
      );

    const isSameAsOld = await PasswordUtil.comparePassword(newPassword, currentPasswordHash);

    if (isSameAsOld) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          RESET_PASSWORD_ERROR_MESSAGES.NEW_PASSWORD_SAME_AS_OLD,
          languageCode,
        ),
      );
    }
  }

  private async verifyOtp(email: string, otp: number, languageCode: string): Promise<void> {
    await OtpUtil.verify({
      email,
      action: OtpAction.ForgotPassword,
      otp,
      languageCode,
    });
  }
}
