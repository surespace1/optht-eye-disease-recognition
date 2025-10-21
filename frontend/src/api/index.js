import axios from 'axios';
import { getToken, clearTokens, refreshAccessToken } from '../utils/auth';

const api = axios.create({
  baseURL: process.env.NODE_ENV === 'production' 
    ? 'https://api.optht.com'
    : 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 10000, // 10秒超时
  retry: 3, // 重试3次
  retryDelay: 1000 // 每次重试间隔1秒
});

// 请求缓存
const cache = new Map();

// 请求取消
const CancelToken = axios.CancelToken;
const source = CancelToken.source();

// 添加请求日志
api.interceptors.request.use(config => {
  console.log(`[API Request] ${config.method.toUpperCase()} ${config.url}`);
  return config;
});

// 请求拦截器
api.interceptors.request.use(config => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, error => {
  return Promise.reject(error);
});

// 响应拦截器
api.interceptors.response.use(response => {
  return response.data;
}, error => {
  // 不拦截blob请求的401错误，由各自函数处理
  if (error.config.responseType !== 'blob' && error.response) {
    switch (error.response.status) {
      case 401:
        clearTokens();
        window.location.href = '/login';
        break;
      case 403:
        window.location.href = '/verify';
        break;
      default:
        break;
    }
  }
  // 处理网络错误
  if (error.code === 'ECONNABORTED') {
    console.error('[API Error] Request timeout');
    return Promise.reject(new Error('请求超时，请检查网络连接'));
  }
  if (!error.response) {
    console.error('[API Error] Network error');
    return Promise.reject(new Error('网络连接失败，请检查网络设置'));
  }
  return Promise.reject(error);
});

// 检查后端服务状态
export const checkBackendStatus = async () => {
  try {
    const response = await api.get('/health');
    return response.status === 200;
  } catch (error) {
    console.error('[Backend Status] Service unavailable');
    return false;
  }
};

// 封装常用请求方法
export const get = (url, params) => api.get(url, { params });
export const post = (url, data) => api.post(url, data);
export const put = (url, data) => api.put(url, data);
export const del = (url) => api.delete(url);

// 认证相关接口
export const auth = {
  login: (data) => {
    return api.post('/auth/login', {
      email: data.email,
      password: data.password
    }).then(response => {
      // 确保响应包含token
      if (!response.token) {
        throw new Error('登录响应中缺少token');
      }
      return response;
    });
  },
  loginWithCode: (data) => api.post('/auth/login-with-code', data),
  sendCode: (email) => api.post('/auth/send-code', { email }),
  register: (data) => api.post('/auth/register', data),
  verify: (data) => api.post('/auth/verify', data),
  getMe: () => api.get('/auth/me'),
  updatePassword: (data) => api.put('/auth/update-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data)
};

// 图像相关接口
export const image = {
  upload: (formData) => {
    return api.post('/api/images/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        console.log(`Upload Progress: ${percentCompleted}%`);
      },
      timeout: 30000,
    }).then(response => ({
      status: response.status,
      data: response.data,
      message: response.message || '上传成功'
    }));
  },
  batchUpload: (formData) => {
    return api.post('/api/images/batch-upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }).then(response => ({
      status: response.status,
      statistics: response.statistics,
      analysis_reports: response.analysis_reports,
      errors: response.errors,
      message: response.message
    }));
  },
  getHistory: (params = {}) => {
    console.log('[API] Fetching history with params:', params);
    return api.get('/api/images/history', {
      params: {
        page: params.page || 1,
        per_page: params.per_page || 10
      },
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    }).then(response => {
      if (!response.data) {
        throw new Error('Invalid response format');
      }
      return response.data.map(item => ({
        id: item.id,
        analysis_time: item.analysis_time,
        result: item.result,
        confidence: item.confidence,
        details: item.details
      }));
    }).catch(error => {
      console.error('[API] History fetch error:', error);
      if (error.response?.status === 401) {
        return [];
      }
      if (error.response?.status === 500) {
        console.error('Server error, please check backend logs');
      }
      throw error;
    });
  },
  getAnalysisResult: (id) => {
    if (!id) {
      return Promise.reject(new Error('缺少分析ID，请提供有效的分析ID'));
    }
    return api.get(`/api/images/analysis/${id}`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    .then(response => {
      const backendData = response.data;
      // 确保treatmentPlan是数组格式
      const treatmentPlan = backendData.analysis?.treatmentPlan || [];
      const normalizedTreatmentPlan = Array.isArray(treatmentPlan) 
        ? treatmentPlan 
        : treatmentPlan ? [treatmentPlan] : [];

      return {
        id: id,
        analysis_time: backendData.analysis_time || new Date().toISOString(),
        images: backendData.images || {},
        analysis: {
          primary_diagnosis: backendData.analysis?.primary_diagnosis || '未分析',
          confidence: backendData.analysis?.confidence || 0,
          probabilities: backendData.analysis?.probabilities || [],
          recommendation: backendData.analysis?.recommendation || '无建议',
          detailed_diagnosis: backendData.analysis?.detailed_diagnosis || '',
          treatmentPlan: normalizedTreatmentPlan
        }
      };
    }).catch(error => {
      console.error('[API] Report fetch error:', error);
      if (error.response?.status === 404) {
        throw new Error('分析报告未找到');
      }
      throw error;
    });
  },
  deleteReport: (id) => {
    if (!id) {
      return Promise.reject(new Error('缺少分析ID，请提供有效的分析ID'));
    }
    return api.delete(`/api/images/analysis/${id}`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    }).then(response => {
      return {
        success: true,
        message: response.message || '报告删除成功'
      };
    }).catch(error => {
      console.error('[API] Report delete error:', error);
      if (error.response?.status === 404) {
        throw new Error('分析报告未找到');
      }
      if (error.response?.status === 403) {
        throw new Error('无权删除此报告');
      }
      throw error;
    });
  },
  getFile: async (userId, analysisId, filename, options = {}) => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('未授权，请先登录');
      }

      console.log(`Fetching image: /api/images/file/${userId}/${analysisId}/${filename}`);
      
      const response = await fetch(
        `${api.defaults.baseURL}/api/images/file/${userId}/${analysisId}/${filename}?quality=${options.quality || 90}&format=${options.format || 'jpg'}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `请求失败: ${response.status}`);
      }

      const blob = await response.blob();
      if (!blob.size) {
        throw new Error('接收到的图像数据为空');
      }

      console.log('Successfully received image blob:', {
        size: blob.size,
        type: blob.type
      });

      return blob;
    } catch (error) {
      if (error.response?.status === 401) {
        try {
          const newToken = await refreshAccessToken();
          if (newToken) {
            return api.get(`/api/images/file/${userId}/${analysisId}/${filename}`, {
              params: {
                quality: options.quality || 90,
                format: options.format || 'jpg'
              },
              responseType: 'blob',
              headers: {
                'Authorization': `Bearer ${newToken}`
              }
            }).then(response => ({
              blob: response.data,
              contentType: response.headers['content-type'],
              filename: filename
            }));
          }
        } catch (refreshError) {
          clearTokens();
          window.location.href = '/login';
          throw new Error('会话已过期，请重新登录');
        }
      }
      if (error.response?.status === 403) {
        throw new Error('无权访问此资源');
      }
      if (error.response?.status === 404) {
        throw new Error('图像文件未找到');
      }
      throw error;
    }
  }
};

export default api;
