import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ImageWithAuth from '../components/ImageWithAuth';
import { image } from '../api';
import AnalysisResult from '../components/AnalysisResult';

const AnalysisPage = () => {
  const { id: id } = useParams();
  const navigate = useNavigate();
  const [analysisData, setAnalysisData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  console.log(analysisData)
  useEffect(() => {
    const fetchAnalysisData = async () => {
      try {
        // 仅检查ID是否存在
        if (!id) {
          throw new Error('缺少分析ID');
        }

        console.log('Fetching analysis data for ID:', id);
        try {
          const response = await image.getAnalysisResult(id);
          console.log('API Response:', response);
          
          if (!response || !response.images) {
            throw new Error('未收到有效的分析数据');
          }

          // 使用API返回的数据结构
          setAnalysisData({
            images: response.images,
            analysis: response.analysis
          });
        } catch (err) {
          console.error('Detailed API Error:', {
            message: err.message,
            response: err.response?.data,
            status: err.response?.status,
            config: err.config
          });
          throw err;
        }
      } catch (err) {
        console.error('API Error:', err);
          setError(err.message || '获取分析结果失败，请检查报告ID是否正确或稍后再试');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAnalysisData();
  }, [id]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* 标题区域 */}
      <div className="border-b border-gray-200 pb-6 mb-8">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <h1 className="text-3xl font-bold text-gray-800">分析结果</h1>
          <Link 
            to="/reports" 
            className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            返回报告列表
          </Link>
        </div>
      </div>

      {/* 状态显示 */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
          <p className="mt-4 text-gray-600">正在加载分析数据...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        </div>
      )}

      {analysisData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 图像区域 */}
          <div className="order-2 lg:order-1">
            <div className="bg-white p-6 rounded-xl shadow-lg">
              <h2 className="text-xl font-semibold mb-6 text-gray-700">图像分析</h2>
              <div className="grid grid-cols-1 gap-6">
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
                          path={analysisData.images[type]}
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
          </div>
          
          {/* 分析结果区域 */}
          <div className="order-1 lg:order-2">
            <div className="bg-white p-6 rounded-xl shadow-lg">
              <h2 className="text-xl font-semibold mb-4 text-gray-700">诊断结果</h2>
              
              <div className="space-y-4">
                <div className="border-b pb-4">
                  <h3 className="text-lg font-medium text-gray-800">主要诊断</h3>
                  <p className="mt-1 text-gray-600">
                    {analysisData.analysis.primary_diagnosis} 
                    <span className="ml-2 text-primary-600 font-medium">
                      ({analysisData.analysis.confidence}% 置信度)
                    </span>
                  </p>
                </div>

                <div className="border-b pb-4">
                  <h3 className="text-lg font-medium text-gray-800">病症概率分析</h3>
                  <div className="mt-4 space-y-4">
                  {analysisData.analysis.probabilities ? (
                  Object.entries(analysisData.analysis.probabilities).map(([disease, probObj]) => {
                    const percentage = probObj.probability; // 将字符串百分比转换为数字
                    return (
                      <div key={disease} className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-medium text-gray-700">{probObj.disease}</span>
                          <span className="text-primary-600 font-bold">{percentage}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div 
                            className="bg-gradient-to-r from-primary-500 to-primary-700 h-3 rounded-full" 
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })
                  ) : (
                    <div className="text-center py-4 text-gray-500">
                      暂无病症概率数据
                    </div>
                  )}
                  </div>
                </div>

                <div className="border-b pb-4">
                  <h3 className="text-lg font-medium text-gray-800">详细诊断</h3>
                  <p className="mt-1 text-gray-600 whitespace-pre-line">
                    {analysisData.analysis.detailed_diagnosis}
                  </p>
                </div>

                <div className="border-b pb-4">
                  <h3 className="text-lg font-medium text-gray-800">医疗建议</h3>
                  <p className="mt-1 text-gray-600">
                    {analysisData.analysis.recommendation}
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-800">治疗方案</h3>
                  <ul className="mt-2 space-y-2">
                    {Array.isArray(analysisData.analysis.treatmentPlan) ? (
                      analysisData.analysis.treatmentPlan.map((item, index) => (
                        <li key={index} className="flex items-start">
                          <span className="flex-shrink-0 h-5 w-5 text-primary-500 mr-2">•</span>
                          <span className="text-gray-600">{item}</span>
                        </li>
                      ))
                    ) : (
                      <li className="flex items-start">
                        <span className="flex-shrink-0 h-5 w-5 text-primary-500 mr-2">•</span>
                        <span className="text-gray-600">{analysisData.analysis.treatmentPlan || '暂无治疗方案'}</span>
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisPage;
