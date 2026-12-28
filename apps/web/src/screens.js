import CreatePasswordPage from './features/auth/CreatePasswordPage.jsx';
import ForgotPasswordPage from './features/auth/ForgotPasswordPage.jsx';
import LoginPage from './features/auth/LoginPage.jsx';
import SignupPhonePage from './features/auth/SignupPhonePage.jsx';
import VerifyCodePage from './features/auth/VerifyCodePage.jsx';

/** Board number -> real screen. Boards not listed here still show the placeholder. */
export const screens = {
  1.2: LoginPage,
  1.3: ForgotPasswordPage,
  1.4: SignupPhonePage,
  1.5: VerifyCodePage,
  1.6: CreatePasswordPage,
};
