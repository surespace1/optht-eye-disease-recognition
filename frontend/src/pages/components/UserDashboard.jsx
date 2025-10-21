import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { auth, image } from '../../api';

export default function UserDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ username: '', email: '' });
  const [recentReports, setRecentReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalReports: 0,
    normalReports: 0,
    abnormalReports: 0
  });
  const abortControllerRef = useRef(null);

  const fetchData = async (force = false) => {
    if (abortControllerRef.current && !force) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    
    if (force) {
      setLoading(true);
      setReportsLoading(true);
    }
    
    try {
      setError(null);
      const userData = await auth.getMe({ signal: abortControllerRef.current.signal });
      setUser(userData);
      
      if (!userData) {
        throw new Error('auth required');
      }

      const response = await image.getHistory({ 
        signal: abortControllerRef.current.signal
      });
      
      const sortedReports = Array.isArray(response) && response.length 
        ? [...response].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        : [];
      setRecentReports(sortedReports.slice(0, 5));
      
      setStats({
        totalReports: sortedReports.length,
        normalReports: sortedReports.filter(r => r.result == "正常").length,
        abnormalReports: sortedReports.filter(r => r.result != "正常").length
      });
      setLastUpdated(new Date());
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('获取数据失败:', err);
        let errorMsg = '获取数据失败，请稍后重试';
        if (err.message.includes('connection') || err.message.includes('Receiving end')) {
          errorMsg = '无法连接到服务器，请检查网络连接';
        }
        setError(errorMsg);
        setRecentReports([]);
        setUser({ username: '', email: '' });
      }
    } finally {
      setLoading(false);
      setReportsLoading(false);
      abortControllerRef.current = null;
    }
  };

  useEffect(() => {
    fetchData();
    
    const intervalId = setInterval(() => fetchData(false), 5 * 60 * 1000);
    
    return () => {
      clearInterval(intervalId);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const location = useLocation();
  useEffect(() => {
    if (location.state?.refreshDashboard) {
      fetchData(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  if (!image) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center p-8 bg-white rounded-xl shadow-lg">
          <h2 className="text-xl font-bold text-red-600 mb-4">系统配置错误</h2>
          <p className="text-gray-700">缺少报告API模块，请联系管理员</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      {/* 个人信息卡片 */}
      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl shadow-2xl p-8 text-white">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center text-white text-4xl font-bold backdrop-blur-sm">
            {!loading && (user.username?.charAt(0).toUpperCase() || 'U')}
          </div>
          <div className="flex-1">
            {!loading && (
              <>
                <h1 className="text-3xl font-bold">{user.username || '未设置'}</h1>
                <p className="mt-1 text-blue-100">{user.email || '未设置'}</p>
              </>
            )}
          </div>
          <div className="bg-white/20 rounded-xl p-4 self-stretch flex flex-col justify-center backdrop-blur-sm">
            <p className="text-sm text-blue-100">总诊断次数</p>
            <p className="text-2xl font-bold text-white">{stats.totalReports || 0}</p>
          </div>
        </div>
      </div>

      {/* 快捷操作区 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/upload"
          className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-blue-200 hover:-translate-y-1"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">上传图像</h3>
              <p className="mt-1 text-gray-600">上传您的眼底医学图像以进行分析</p>
            </div>
          </div>
        </Link>
        <Link
          to="/reports"
          className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-green-200 hover:-translate-y-1"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">查看报告</h3>
              <p className="mt-1 text-gray-600">查看历史诊断报告和分析结果</p>
            </div>
          </div>
        </Link>
        <Link
          to="/profile"
          className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-purple-200 hover:-translate-y-1"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">个人设置</h3>
              <p className="mt-1 text-gray-600">管理您的账户和个人信息</p>
            </div>
          </div>
        </Link>
      </div>

      {/* 报告摘要区 */}
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-2xl font-bold text-gray-900">诊断报告摘要</h3>
            {lastUpdated && (
              <p className="text-sm text-gray-500 mt-1">
                最后更新: {lastUpdated.toLocaleTimeString()}
                {error && <span className="text-red-500 ml-2">• {error}</span>}
              </p>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={fetchData}
              disabled={loading || reportsLoading}
              className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 transition-colors duration-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              刷新
            </button>
            <Link to="/reports" className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 no-underline transition-colors duration-200">
              查看全部
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border border-blue-200 shadow-sm hover:shadow-md transition-shadow duration-300">
            <p className="text-sm text-blue-800 font-medium">总诊断次数</p>
            <p className="text-3xl font-bold text-blue-900 mt-1">{stats.totalReports || 0}</p>
            <div className="mt-2 h-1 w-full bg-blue-200 rounded-full">
              <div 
                className="h-1 bg-blue-500 rounded-full" 
                style={{ width: `${(stats.totalReports / Math.max(stats.totalReports, 1)) * 100}%` }}
              ></div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-5 border border-green-200 shadow-sm hover:shadow-md transition-shadow duration-300">
            <p className="text-sm text-green-800 font-medium">正常报告</p>
            <p className="text-3xl font-bold text-green-900 mt-1">{stats.normalReports || 0}</p>
            <div className="mt-2 h-1 w-full bg-green-200 rounded-full">
              <div 
                className="h-1 bg-green-500 rounded-full" 
                style={{ width: `${(stats.normalReports / Math.max(stats.totalReports, 1)) * 100}%` }}
              ></div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-5 border border-red-200 shadow-sm hover:shadow-md transition-shadow duration-300">
            <p className="text-sm text-red-800 font-medium">异常报告</p>
            <p className="text-3xl font-bold text-red-900 mt-1">{stats.abnormalReports || 0}</p>
            <div className="mt-2 h-1 w-full bg-red-200 rounded-full">
              <div 
                className="h-1 bg-red-500 rounded-full" 
                style={{ width: `${(stats.abnormalReports / Math.max(stats.totalReports, 1)) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {reportsLoading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : recentReports.length === 0 ? (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="mt-2 text-lg font-medium text-gray-900">暂无诊断报告</h3>
              <p className="mt-1 text-gray-500">您尚未进行过任何诊断分析</p>
              <div className="mt-6">
                <Link
                  to="/upload"
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors duration-200"
                >
                  上传图像
                </Link>
              </div>
            </div>
          ) : (
            recentReports.map((report) => (
              <div key={report.id} className="flex justify-between items-center p-4 hover:bg-gray-50 rounded-lg transition-colors duration-200 border border-gray-100">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-gray-900">
                      {report.file_name}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(report.analysis_time).toLocaleDateString()}
                    </span>
                    <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                      report.result == "正常" 
                        ? 'bg-green-100 text-green-800' 
                        : report.confidence > 70 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {report.result == "正常" ? "低风险" : report.confidence > 70 ? '高风险' : '中风险'}
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm">{report.primary_diagnosis}</p>
                  <div className="flex items-center mt-2">
                    <span className="text-xs text-gray-500 mr-2">置信度:</span>
                    <div className="flex-1 max-w-xs bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          report.result == "正常" 
                            ? 'bg-green-500' 
                            : report.confidence > 70 
                              ? 'bg-red-500' 
                              : 'bg-yellow-500'
                        }`}
                        style={{ width: `${report.confidence}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-medium ml-2">{report.confidence}%</span>
                  </div>
                </div>
                <Link 
                  to={`/reports/${report.id}`} 
                  className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 text-sm transition-colors duration-200"
                >
                  详情
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
