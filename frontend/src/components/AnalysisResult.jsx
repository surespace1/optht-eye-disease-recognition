import { useState } from 'react';

export default function AnalysisResult({ result, isLoading, error }) {
  const [activeTab, setActiveTab] = useState('diagnosis');

  if (isLoading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-6">分析结果</h2>
        <div className="flex flex-col justify-center items-center h-32 space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="text-gray-600">正在加载分析结果...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-6">分析结果</h2>
        <div className="flex items-center space-x-2 p-4 bg-red-50 rounded text-red-600">
          <span className="text-xl">⚠️</span>
          <p>加载分析结果时出错: {error}</p>
        </div>
      </div>
    );
  }

  // 确保数据格式正确
  const safeResult = {
    ...result,
    primary_diagnosis: result.primary_diagnosis || '未分析',
    confidence: result.confidence || 0,
    recommendation: result.recommendation || '无建议',
    detailed_diagnosis: result.detailed_diagnosis || '',
    probabilities: Array.isArray(result.probabilities) ? result.probabilities : [],
    treatmentPlan: Array.isArray(result.treatmentPlan) ? result.treatmentPlan : []
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-2xl font-bold mb-6">分析结果</h2>

      {/* 结果概览 */}
      <div className="mb-8">
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-100">
          <h3 className="text-xl font-semibold mb-4 pb-2 border-b border-gray-200 flex items-center">
            <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            诊断概览
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                主要诊断：
              </span>
              <span className="font-medium text-lg px-3 py-1 rounded-md bg-blue-50 text-blue-800">
                {result.primary_diagnosis}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600">置信度：</span>
              <div className="flex items-center space-x-2">
                <div className="w-32 bg-gray-200 rounded-full h-2.5">
                  <div 
                    className={`h-2.5 rounded-full ${
                      result.confidence > 80 
                        ? 'bg-green-500' 
                        : result.confidence > 50 
                          ? 'bg-yellow-500' 
                          : 'bg-red-500'
                    }`}
                    style={{ width: `${result.confidence}%` }}
                  ></div>
                </div>
                <span className="font-medium w-12 text-right">{result.confidence}%</span>
              </div>
            </div>
            <div className="flex justify-between items-start py-2">
              <span className="text-gray-600">建议：</span>
              <div className="max-w-md bg-blue-50 px-4 py-3 rounded-lg border border-blue-100">
                <p className="text-blue-800 font-medium">{result.recommendation}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 详细结果导航 */}
      <nav className="flex space-x-2 mb-6">
        {['diagnosis', 'probability', 'treatment'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 rounded-t-lg transition-colors ${
              activeTab === tab
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {tab === 'diagnosis' && '详细诊断'}
            {tab === 'probability' && '概率分布'}  
            {tab === 'treatment' && '治疗方案'}
          </button>
        ))}
      </nav>

      {/* 详细结果内容 */}
      <div>
        {activeTab === 'diagnosis' && (
          <div>
            <h4 className="text-lg font-semibold mb-4">详细诊断信息</h4>
            <p className="text-gray-600">{result.detailed_diagnosis}</p>
          </div>
        )}

        {activeTab === 'probability' && (
          <div>
            <h4 className="text-lg font-semibold mb-4 flex items-center">
              <svg className="w-5 h-5 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              疾病概率分布
            </h4>
            <div className="space-y-4">
              {result.probabilities.map((item, index) => (
                <div key={index} className="flex items-center space-x-4">
                  <div className="w-1/4 text-gray-600 text-sm">{item.disease}</div>
                  <div className="flex-1 flex items-center space-x-4">
                    <div className="flex-1 bg-gray-100 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${
                          item.probability > 70 
                            ? 'bg-red-500' 
                            : item.probability > 30 
                              ? 'bg-yellow-500' 
                              : 'bg-green-500'
                        }`}
                        style={{ width: `${item.probability}%` }}
                      ></div>
                    </div>
                    <div className="w-16 text-right font-medium">
                      {item.probability}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-sm text-gray-500">
              <p>注：概率值表示系统检测到该疾病特征的可能性</p>
            </div>
          </div>
        )}

        {activeTab === 'treatment' && (
          <div>
            <h4 className="text-lg font-semibold mb-4 flex items-center">
              <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              治疗方案建议
            </h4>
            <div className="grid gap-4 md:grid-cols-2">
              {result.treatmentPlan.map((item, index) => (
                <div key={index} className="bg-green-50 p-4 rounded-lg border border-green-100">
                  <div className="flex items-start">
                    <span className="flex-shrink-0 bg-green-100 text-green-800 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    <p className="text-green-800">{item}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-sm text-gray-500">
              <p>注：治疗方案仅供参考，具体请遵医嘱</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
