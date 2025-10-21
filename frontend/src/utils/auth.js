import CryptoJS from 'crypto-js';
import api from '../api';

const SECRET_KEY = import.meta.env.VITE_CRYPTO_SECRET || 'default-secret-key';

// 加密存储
const encrypt = (data) => {
  return CryptoJS.AES.encrypt(data, SECRET_KEY).toString();
};

// 解密存储
const decrypt = (data) => {
  const bytes = CryptoJS.AES.decrypt(data, SECRET_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
};

// Token 管理
export const getToken = () => {
  const encryptedToken = localStorage.getItem('access_token');
  return encryptedToken ? decrypt(encryptedToken) : null;
};

export const setToken = (token) => {
  const encryptedToken = encrypt(token);
  localStorage.setItem('access_token', encryptedToken);
};

export const getRefreshToken = () => {
  const encryptedToken = localStorage.getItem('refresh_token');
  return encryptedToken ? decrypt(encryptedToken) : null;
};

export const setRefreshToken = (token) => {
  const encryptedToken = encrypt(token);
  localStorage.setItem('refresh_token', encryptedToken);
};

export const clearTokens = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};

// Token 验证
export const isAuthenticated = () => {
  const token = getToken();
  if (!token) return false;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 > Date.now();
  } catch (error) {
    console.error('Token解析错误:', error);
    return false;
  }
};

// Token 自动续期
let refreshPromise = null;
export const refreshAccessToken = async () => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = new Promise(async (resolve, reject) => {
    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await api.post('/auth/refresh', { refreshToken });
      setToken(response.accessToken);
      setRefreshToken(response.refreshToken);
      resolve(response.accessToken);
    } catch (error) {
      clearTokens();
      reject(error);
    } finally {
      refreshPromise = null;
    }
  });

  return refreshPromise;
};

// Token 失效处理
let tokenExpiredCallback = null;
export const onTokenExpired = (callback) => {
  tokenExpiredCallback = callback;
};

export const handleTokenExpiration = () => {
  if (!isAuthenticated()) {
    clearTokens();
    if (tokenExpiredCallback) {
      tokenExpiredCallback();
    } else {
      window.location.href = '/login';
    }
  }
};
