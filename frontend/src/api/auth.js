import api from './axios';

export const getMeRequest = () => api.get('/auth/me');
export const getAuthProvidersRequest = () => api.get('/auth/providers');
export const googleLoginRequest = (credential) => api.post('/auth/google', { credential });
export const loginRequest = (data) => api.post('/auth/login', data);
export const registerRequest = (data) => api.post('/auth/register', data);
export const verifyRegistrationRequest = (email, code) =>
  api.post('/auth/register/verify', { email, code });
export const resendRegistrationCodeRequest = (email) =>
  api.post('/auth/register/resend', { email });
export const logoutRequest = () => api.post('/auth/logout');
export const forgotPasswordRequest = (email) => api.post('/auth/forgot-password', { email });
export const verifyCodeRequest = (email, code) => api.post('/auth/verify-code', { email, code });
export const resetPasswordRequest = (password, confirmPassword) =>
  api.post('/auth/reset-password', { password, confirmPassword });
