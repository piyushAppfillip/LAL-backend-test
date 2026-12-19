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
  AuthResponse,
  CodeLoginService,
  EmailResponse,
  LoginService,
  PasswordResetService,
  SignupService,
} from './helper';

class AuthService {
  private signupService: SignupService;
  private loginService: LoginService;
  private codeLoginService: CodeLoginService;
  private passwordResetService: PasswordResetService;

  constructor() {
    this.signupService = new SignupService();
    this.loginService = new LoginService();
    this.codeLoginService = new CodeLoginService();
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

  async sendLoginCode(data: LoginCodeDto, languageCode: string): Promise<EmailResponse> {
    return this.codeLoginService.sendCode(data, languageCode);
  }

  async loginWithCode(data: VerifyLoginCodeDto, languageCode: string): Promise<AuthResponse> {
    return this.codeLoginService.login(data, languageCode);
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
