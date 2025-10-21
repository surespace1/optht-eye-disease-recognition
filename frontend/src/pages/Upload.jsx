import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { image } from '../api';
import ImagePreview from '../components/ImagePreview';
import AnalysisResult from '../components/AnalysisResult';

const UploadPage = () => {
  const [leftImage, setLeftImage] = useState(null);
  const [rightImage, setRightImage] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [batchResults, setBatchResults] = useState([]);
  const [currentBatch, setCurrentBatch] = useState(0);
  const [totalBatches, setTotalBatches] = useState(0);
  const [failedBatches, setFailedBatches] = useState([]);
  const [isBatchUploading, setIsBatchUploading] = useState(false);
  const [selectedBatchFiles, setSelectedBatchFiles] = useState([]);
  const navigate = useNavigate();


  const handleImageUpload = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // 验证文件是否存在
    if (!leftImage || !rightImage) {
      setError('请选择左右眼图像文件');
      setIsLoading(false);
      return;
    }

    // 验证文件类型
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(leftImage.type) || !validTypes.includes(rightImage.type)) {
      setError('仅支持JPEG/PNG格式的图片');
      setIsLoading(false);
      return;
    }

    // 验证文件大小 (最大5MB)
    const maxSize = 5 * 1024 * 1024;
    if (leftImage.size > maxSize || rightImage.size > maxSize) {
      setError('图片大小不能超过5MB');
      setIsLoading(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('left_image', leftImage, leftImage.name);
      formData.append('right_image', rightImage, rightImage.name);

      console.log('FormData内容:', {
        leftImage: { name: leftImage.name, size: leftImage.size, type: leftImage.type },
        rightImage: { name: rightImage.name, size: rightImage.size, type: rightImage.type }
      });

      const response = await image.upload(formData).catch(err => {
        throw new Error(`上传失败: ${err.message || '未知错误'}`);
      });
      
      if (!response || !response.status || !response.data.analysis_id) {
        throw new Error('服务器返回无效响应: 缺少分析ID');
      }
      
      navigate(`/analysis/${response.data.analysis_id}`, {
        state: {
          message: '分析已开始，请稍后查看结果'
        }
      });
    } catch (err) {
      setError(err.message || '上传失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const handleBatchUpload = async (files) => {
    setIsLoading(true);
    setIsBatchUploading(true);
    setError('');
    setFailedBatches([]);

    const BATCH_SIZE = 10; // 5对文件=10个文件
    const DELAY_BETWEEN_BATCHES = 1000; // 1秒
    
    try {
      const totalFiles = files.length;
      const batchCount = Math.ceil(totalFiles / BATCH_SIZE);
      setTotalBatches(batchCount);

      let allResults = [];
      
      for (let i = 0; i < batchCount; i++) {
        setCurrentBatch(i + 1);
        const start = i * BATCH_SIZE;
        const end = start + BATCH_SIZE;
        const batchFiles = files.slice(start, end);

        try {
          const formData = new FormData();
          batchFiles.forEach(file => {
            formData.append('images', file);
          });

          const response = await image.batchUpload(formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          });

          const batchResults = response.analysis_reports.map(report => ({
            id: report.pair_id,
            link: `/analysis/${report.pair_id}`,
            status: '完成',
            diagnosis: report.diagnosis,
            confidence: report.confidence,
            recommendation: report.recommendation
          }));

          allResults = [...allResults, ...batchResults];
          setBatchResults(allResults);

          if (i < batchCount - 1) {
            await delay(DELAY_BETWEEN_BATCHES);
          }
        } catch (err) {
          console.error(`Batch ${i + 1} failed:`, err);
          setFailedBatches(prev => [...prev, i + 1]);
          setError(`批次 ${i + 1} 上传失败: ${err.message}`);
        }
      }
    } catch (err) {
      setError(err.message || '批量上传过程中发生错误');
    } finally {
      setIsLoading(false);
      setIsBatchUploading(false);
    }
  };

  useEffect(() => {
    // 组件加载时清空批量结果
    setBatchResults([]);
  }, []);

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">图像分析</h1>
          <p className="text-gray-500 mt-1">上传您的眼部图像进行专业分析</p>
        </div>
        <Link
          to="/reports"
          className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded-lg text-sm text-gray-700 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          查看历史记录
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 图像预览 */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h2 className="text-xl font-semibold text-gray-800">图像预览</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {leftImage && (
                <div className="group relative">
                  <h3 className="text-sm font-medium mb-2 text-gray-700">左眼图像</h3>
                  <div className="relative overflow-hidden rounded-lg border border-gray-200">
                    <img
                      src={URL.createObjectURL(leftImage)}
                      alt="Left Eye"
                      className="w-full h-48 object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  </div>
                </div>
              )}
              {rightImage && (
                <div className="group relative">
                  <h3 className="text-sm font-medium mb-2 text-gray-700">右眼图像</h3>
                  <div className="relative overflow-hidden rounded-lg border border-gray-200">
                    <img
                      src={URL.createObjectURL(rightImage)}
                      alt="Right Eye"
                      className="w-full h-48 object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  </div>
                </div>
              )}
            </div>
            {analysisResult?.fusedImage && (
              <div className="mt-4">
                <h3 className="text-sm font-medium mb-2">融合图像</h3>
                <img
                  src={analysisResult.fusedImage}
                  alt="Fused Image"
                  className="w-full rounded"
                />
              </div>
            )}
          </div>
        </div>

        {/* 单次上传 */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <h2 className="text-xl font-semibold text-gray-800">单次上传</h2>
          </div>
          <form onSubmit={handleImageUpload}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">左眼图像</label>
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setLeftImage(e.target.files[0])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    required
                  />
                  <div className="flex items-center justify-between px-4 py-3 border border-gray-300 border-dashed rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                    <span className="text-gray-500 truncate">
                      {leftImage ? leftImage.name : '选择文件...'}
                    </span>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700">右眼图像</label>
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setRightImage(e.target.files[0])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    required
                  />
                  <div className="flex items-center justify-between px-4 py-3 border border-gray-300 border-dashed rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                    <span className="text-gray-500 truncate">
                      {rightImage ? rightImage.name : '选择文件...'}
                    </span>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </div>
                </div>
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    上传中...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    开始分析
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* 批量上传 */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            <h2 className="text-xl font-semibold text-gray-800">批量上传</h2>
          </div>
          <div className="space-y-4">
            <div className="relative">
              <input
                type="file"
                webkitdirectory="true"
                directory="true"
                accept="image/*"
                onChange={(e) => {
                  const files = Array.from(e.target.files);
                  if (files.length % 2 !== 0) {
                    setError('1.文件夹必须包含成对的左右眼图像（检测到奇数文件）' +
                        '2.文件夹内容必须为图片格式，上传内容非图片');
                    return;
                  }
                  files.sort(((a, b) => a.name.localeCompare(b.name)));
                  setSelectedBatchFiles(prev => [...prev, ...files]);
                  setError('');
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                id="batch-upload-input"
              />
              <label htmlFor="batch-upload-input" className="flex flex-col items-center justify-center px-6 py-12 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-gray-600 font-medium">拖放文件夹或点击选择</p>
                <p className="text-gray-500 text-sm mt-1">支持批量上传成对的左右眼图像</p>
              </label>
            </div>

            {selectedBatchFiles.length > 0 && (
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">已选择 {selectedBatchFiles.length} 个文件</span>
                    <button 
                      onClick={() => document.getElementById('batch-upload-input').click()}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      继续添加
                    </button>
                  </div>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {selectedBatchFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between px-4 py-2 border-b border-gray-100 hover:bg-gray-50">
                      <div className="flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                        <span className="text-sm text-gray-700 truncate max-w-xs">{file.name}</span>
                      </div>
                      <button 
                        onClick={() => {
                          const newFiles = [...selectedBatchFiles];
                          newFiles.splice(index, 1);
                          setSelectedBatchFiles(newFiles);
                        }}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
            <h3 className="text-sm font-medium text-blue-800 mb-2">上传要求：</h3>
            <ul className="space-y-1 text-sm text-blue-700">
              <li className="flex items-start gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>文件命名需以_left.jpg和_right.jpg结尾</span>
              </li>
              <li className="flex items-start gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>必须成对上传（偶数文件）</span>
              </li>
              <li className="flex items-start gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>按文件名排序后自动配对</span>
              </li>
            </ul>
          </div>


          {/* 批量结果展示 */}
          <div className="mt-4 p-4 bg-gray-50 rounded">
            <h3 className="font-medium mb-2">
              批量分析结果（{batchResults.length}项）
              {isBatchUploading && (
                <span className="ml-2 text-sm text-gray-500">
                  上传中: 批次 {currentBatch}/{totalBatches}
                </span>
              )}
              {failedBatches.length > 0 && (
                <span className="ml-2 text-sm text-red-500">
                  失败批次: {failedBatches.join(', ')}
                </span>
              )}
            </h3>
            <div className="space-y-2 overflow-y-auto max-h-96">
              {batchResults.map((result) => (
                <div key={result.id} className="p-4 bg-white rounded shadow-sm border-l-4 border-blue-200">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <a
                        href={result.link}
                        className="text-blue-600 hover:text-blue-800 font-medium no-underline"
                      >
                        #{result.id}
                      </a>
                      <span className="ml-2 text-sm text-gray-500">{result.status}</span>
                    </div>
                    <span className={`px-2 py-1 text-sm rounded ${
                      result.diagnosis === '正常' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {result.diagnosis || '分析中...'}
                    </span>
                  </div>
                  <div className="text-sm">
                    <div className="flex items-center mb-1">
                      <span className="w-24 text-gray-500">置信度：</span>
                      <div className="flex-1 bg-gray-200 rounded h-2">
                        <div
                          className="bg-blue-500 h-2 rounded"
                          style={{ width: `${result.confidence}%` }}
                        ></div>
                      </div>
                      <span className="ml-2 text-gray-600">{result.confidence}%</span>
                    </div>
                    <div className="text-gray-600">
                      <span className="font-medium">建议：</span>
                      {result.recommendation || '暂无建议'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          {selectedBatchFiles.length > 0 && (
            <button
              onClick={() => handleBatchUpload(selectedBatchFiles)}
              disabled={isBatchUploading}
              className="w-full mt-4 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isBatchUploading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  上传中...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  开始分析
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 text-sm text-gray-500 text-center">
        注意：文件夹上传功能需要Chrome/Edge最新版本浏览器
      </div>

      {error && (
        <div className="mt-4 text-red-500">
          {error}
        </div>
      )}
    </div>
  );
};

export default UploadPage;
