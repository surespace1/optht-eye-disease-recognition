import { useEffect, useState } from 'react';
import ImageWithAuth from '../components/ImageWithAuth';
import { Link, useParams } from 'react-router-dom';
import { isAuthenticated } from '../utils/auth';
import { image } from '../api/index';

export default function ReportsPage() {
  const { id } = useParams();
  const [history, setHistory] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const authenticated = isAuthenticated();

  useEffect(() => {
    if (authenticated) {
      if (id) {
        fetchReport(id);
      } else {
        fetchHistory();
      }
    }
  }, [authenticated, id]);

  const fetchReport = async (reportId) => {
    try {
      setLoading(true);
      const reportData = await image.getAnalysisResult(reportId);

      setReport(reportData);
    } catch (error) {
      console.error('获取报告详情失败:', error);
      if (error.response && error.response.status === 401) {
        window.location.href = '/login';
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const historyData = await image.getHistory();
      // 确保数据是数组且包含必要的字段
      if (Array.isArray(historyData)) {
        const processedData = historyData.map((item, index) => ({
          ...item,
          // 确保图片路径存在
          image_path: item.image_path || '',
          // 确保分析ID存在 - 如果没有_id则使用索引作为fallback
          id: item.id
        }));
        setHistory(processedData);
      } else {
        console.error('获取的历史记录格式不正确:', historyData);
        setHistory([]);
      }
    } catch (error) {
      console.error('获取历史记录失败:', error);
      // 检查是否是认证错误
      if (error.response && error.response.status === 401) {
        // 清除本地token并重定向到登录页
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname);
      }
    } finally {
      setLoading(false);
    }
  };

  if (id && report) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">诊断报告详情</h1>
            <Link
              to="/reports"
              className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              返回列表
            </Link>
          </div>
          
          <div className="bg-white rounded-lg shadow p-8">
            <div className="grid grid-cols-1 gap-8">
              <div>
                <h2 className="text-xl font-semibold mb-4">基本信息</h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500">诊断时间</p>
                    <p>{new Date(report.analysis_time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <h2 className="text-xl font-semibold">诊断图像</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                  {[
                    {type: 'original_left', label: '原始左眼'},
                    {type: 'original_right', label: '原始右眼'}, 
                    {type: 'balanced_left', label: '平衡左眼'},
                    {type: 'balanced_right', label: '平衡右眼'},
                    {type: 'fused', label: '融合图像'}
                  ].map(({type, label}) => (
                    <div 
                      key={type}
                      className="group relative bg-white rounded-xl shadow-md overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                    >
                      <div className="p-4">
                        <h3 className="text-sm font-medium text-gray-700 mb-2">{label}</h3>
                        <div className="aspect-w-1 aspect-h-1">
                          <ImageWithAuth
                            path={report.images?.[type]}
                            alt={label}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        </div>
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                <h2 className="text-xl font-semibold">分析结果</h2>
                <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 rounded-lg p-4">
                      <p className="text-sm font-medium text-blue-600 mb-1">主要诊断</p>
                      <p className="text-lg font-semibold text-gray-800">
                        {report.analysis?.primary_diagnosis || '未分析'}
                        {report.analysis?.confidence && (
                          <span className="ml-2 text-sm font-normal text-blue-500">
                            ({Number(report.analysis.confidence).toFixed(2)}% 置信度)
                          </span>
                        )}
                      </p>
                    </div>
                    
                    <div className="bg-indigo-50 rounded-lg p-4">
                      <p className="text-sm font-medium text-indigo-600 mb-1">治疗建议</p>
                      <p className="text-gray-800">
                        {report.analysis?.treatmentPlan || '无建议'}
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm font-medium text-gray-600 mb-2">详细诊断</p>
                    <div className="prose prose-sm max-w-none text-gray-700">
                      {report.analysis?.detailed_diagnosis || '无'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">请先登录</h1>
          <Link
            to="/login"
            className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
          >
            前往登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">诊断历史记录</h1>
          <Link
            to="/upload"
            className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
          >
            上传新图像
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : history.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">暂无历史记录</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">诊断时间</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">报告名称</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">诊断结果</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">置信度</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {new Date(item.analysis_time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {item.file_name || '未命名报告'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {item.result}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {item.confidence ? `${Number(item.confidence).toFixed(2)}%` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex space-x-2">
                        <Link
                          to={`/analysis/${item.id}`}
                          className="text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50"
                        >
                          详情
                        </Link>
                        {item.image_path && (
                          <Link
                            to={`/images/${item.id}`}
                            className="text-indigo-600 hover:text-indigo-800 px-2 py-1 rounded hover:bg-indigo-50"
                          >
                            查看图片
                          </Link>
                        )}
                        <button
                          onClick={async (e) => {
                            e.preventDefault();
                            if (window.confirm('确定要删除此报告吗？此操作将永久删除报告数据和相关图像。')) {
                              try {
                                await image.deleteReport(item.id);
                                fetchHistory(); // 刷新列表
                              } catch (error) {
                                console.error('删除报告失败:', error);
                                alert('删除报告失败，请重试');
                              }
                            }
                          }}
                          className="text-red-600 hover:text-red-800 px-2 py-1 rounded hover:bg-red-50"
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
