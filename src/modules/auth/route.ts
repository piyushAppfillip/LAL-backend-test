import { Router } from 'express';
import { authController } from './controller';
import { forgotPasswordLimiter } from './middleware';
import { validateDTO } from '@/middlewares/global.middleware';
import {
  CompleteSignupDto,
  ForgotPasswordDto,
  LoginCodeDto,
  LoginDto,
  LogoutDto,
  ResetPasswordDto,
  SignupDto,
  VerifyLoginCodeDto,
} from './dto';

const router = Router();

router.post('/signup', validateDTO(SignupDto), authController.signup);
router.post('/complete-signup', validateDTO(CompleteSignupDto), authController.completeSignup);
router.post('/login', validateDTO(LoginDto), authController.login);

/* ***** Login without a password: email -> code -> in. A new email gets an account. ***** */
router.post('/code', validateDTO(LoginCodeDto), authController.sendLoginCode);
router.post('/code/verify', validateDTO(VerifyLoginCodeDto), authController.loginWithCode);

router.post('/logout', validateDTO(LogoutDto), authController.logout);

router.post(
  '/forgot-password',
  // forgotPasswordLimiter,
  validateDTO(ForgotPasswordDto),
  authController.forgotPassword,
);
router.post('/reset-password', validateDTO(ResetPasswordDto), authController.resetPassword);

export default router;
