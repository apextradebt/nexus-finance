import { AuthLoginService } from '../services/auth.login.service';
const loginService = new AuthLoginService();
export const authMutations = {
  login: {
    mutationFn: loginService.loginRequest,
    onSuccess: loginService.onLoginSuccess,
    meta: {
      errorMessage: loginService.onLoginFail,
    },
  },
};
