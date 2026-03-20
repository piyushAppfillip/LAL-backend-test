import {
  SignupDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  LoginDto,
  CompleteSignupDto,
  LogoutDto,
} from './dto';
import {
  AuthResponse,
  EmailResponse,
  LoginService,
  PasswordResetService,
  SignupService,
} from './helper';

class AuthService {
  private signupService: SignupService;
  private loginService: LoginService;
  private passwordResetService: PasswordResetService;

  constructor() {
    this.signupService = new SignupService();
    this.loginService = new LoginService();
    this.passwordResetService = new PasswordResetService();
  }

  /* ***** Signup operations ***** */
  async signup(data: SignupDto, languageCode: string): Promise<EmailResponse> {
    return this.signupService.initiateSignup(data, languageCode);
  }

  async completeSignUp(data: CompleteSignupDto, languageCode: string): Promise<AuthResponse> {
    return this.signupService.completeSignup(data, languageCode);
  }

  /* ***** Login operations ***** */
  async login(data: LoginDto, languageCode: string): Promise<AuthResponse> {
    return this.loginService.login(data, languageCode);
  }

  /* ***** Logout operations ***** */
  async logout(userId: string, data: LogoutDto): Promise<any> {
    return this.loginService.logout(userId, data);
  }

  /* ***** Password reset operations ***** */
  async forgotPassword(data: ForgotPasswordDto, languageCode: string): Promise<EmailResponse> {
    return this.passwordResetService.initiateForgotPassword(data, languageCode);
  }

  async resetPassword(data: ResetPasswordDto, languageCode: string): Promise<void> {
    return this.passwordResetService.resetPassword(data, languageCode);
  }
}

export const authService = new AuthService();
