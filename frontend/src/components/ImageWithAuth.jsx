import { useState, useEffect } from 'react';
import { image } from '../api/index';

export default function ImageWithAuth({ path, alt, className }) {
  const [imageUrl, setImageUrl] = useState(null);

  useEffect(() => {
    if (!path) return;
    console.log('Received path:', path);

    // 从路径中提取userId和analysisId
    const match = path.match(/\/api\/images\/file\/(\d+)\/(\d+)\/(.+)/);
    console.log('Regex match result:', match);
    if (!match) {
      console.error('Invalid image path format:', path);
      return;
    }

    const [, userId, analysisId, filename] = match;

    const fetchImage = async () => {
      try {
        console.log('Fetching image with params:', {
          userId,
          analysisId, 
          filename,
          quality: 90,
          format: 'jpg'
        });
        
        const blob = await image.getFile(userId, analysisId, filename, {
          quality: 90,
          format: 'jpg'
        });
        
        if (!blob) {
          throw new Error('Received empty blob data');
        }

        console.log('Successfully fetched image blob:', {
          size: blob.size,
          type: blob.type
        });

        const url = URL.createObjectURL(blob);
        setImageUrl(url);
      } catch (error) {
        console.error('Image load failed:', {
          message: error.message,
          stack: error.stack,
          time: new Date().toISOString()
        });

        if (error.message.includes('未授权') || 
            error.message.includes('会话已过期') ||
            error.message.includes('无权访问')) {
          window.location.href = '/login';
        } else if (error.message.includes('未找到')) {
          console.warn('Image not found, showing placeholder');
        }
      }
    };

    fetchImage();

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [path]);

  if (!imageUrl) {
    return (
      <div className={`${className} bg-gray-100 flex items-center justify-center`}>
        <span className="text-gray-400">加载中...</span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      className={className}
      onError={() => setImageUrl(null)}
    />
  );
}
