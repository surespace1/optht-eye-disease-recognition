import { useState, useEffect } from 'react';
import { image } from '../api';

export default function ImagePreview({ type, analysisData }) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [viewMode, setViewMode] = useState('fused'); // 'left', 'right', 'fused'
  const [imageUrl, setImageUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadImage = async () => {
      if (!analysisData || !analysisData.id || !analysisData.user_id) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const filename = type === 'original_left' ? 'original_left.jpg' :
                         type === 'original_right' ? 'original_right.jpg' :
                         type === 'balanced_left' ? 'balanced_left.jpg' :
                         type === 'balanced_right' ? 'balanced_right.jpg' :
                         'fused.jpg';

        const { blob } = await image.getFile(
          analysisData.user_id,
          analysisData.id,
          filename,
          {
            quality: 90,
            format: 'jpg'
          }
        );
        
        const url = URL.createObjectURL(blob);
        setImageUrl(url);
      } catch (err) {
        console.error('Failed to load image:', err);
        let errorMessage = 'Failed to load image';
        if (err.response?.status === 422) {
          errorMessage = 'Invalid image parameters';
        } else if (err.response?.status === 404) {
          errorMessage = 'Image not found';
        } else if (err.message) {
          errorMessage = err.message;
        }
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    loadImage();

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [type, analysisData]);

  const handleZoom = (direction) => {
    setZoomLevel(prev => {
      const newLevel = direction === 'in' ? prev + 0.1 : prev - 0.1;
      return Math.min(Math.max(newLevel, 0.5), 3); // 限制缩放范围在0.5-3倍
    });
  };

  if (loading) {
    return (
      <div className="w-full h-96 bg-gray-100 rounded flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-96 bg-gray-100 rounded flex items-center justify-center text-red-500">
        {error}
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="absolute top-0 right-0 space-x-2 p-2 bg-white/50 rounded-bl">
        {/* 视图模式切换 */}
        <div className="flex space-x-2 mb-2">
          <button
            onClick={() => setViewMode('left')}
            className={`px-2 py-1 rounded ${
              viewMode === 'left' ? 'bg-blue-500 text-white' : 'bg-gray-200'
            }`}
          >
            左图
          </button>
          <button
            onClick={() => setViewMode('right')}
            className={`px-2 py-1 rounded ${
              viewMode === 'right' ? 'bg-blue-500 text-white' : 'bg-gray-200'
            }`}
          >
            右图
          </button>
          <button
            onClick={() => setViewMode('fused')}
            className={`px-2 py-1 rounded ${
              viewMode === 'fused' ? 'bg-blue-500 text-white' : 'bg-gray-200'
            }`}
          >
            融合
          </button>
        </div>

        {/* 缩放控制 */}
        <button 
          onClick={() => handleZoom('in')}
          className="px-2 py-1 bg-gray-200 rounded hover:bg-gray-300"
        >
          +
        </button>
        <button
          onClick={() => handleZoom('out')}
          className="px-2 py-1 bg-gray-200 rounded hover:bg-gray-300"
        >
          -
        </button>
      </div>
      
      <div className="relative w-full h-96 bg-gray-100 rounded overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="Preview"
            className="w-full h-full object-contain"
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400">
            暂无图像
          </div>
        )}
      </div>
    </div>
  );
}
