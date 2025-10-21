import { useState, useEffect } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { motion } from 'framer-motion';
import FeatureDetail from './FeatureDetail';

const HeroSection = () => {
  const [activeFeature, setActiveFeature] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const slides = [
    { 
      title: "糖尿病视网膜病变检测",
      desc: "AI精准识别早期病变特征"
    },
    { 
      title: "青光眼早期筛查", 
      desc: "及时发现视神经损伤迹象"
    },
    { 
      title: "黄斑变性诊断",
      desc: "精确分析黄斑区病变程度"
    }
  ];

  const features = [
    {
      title: "智能诊断",
      desc: "AI精准分析眼底图像",
      icon: "🔍"
    },
    {
      title: "快速分析",
      desc: "30秒内获取诊断结果",
      icon: "⚡"
    },
    {
      title: "报告生成",
      desc: "自动生成详细报告",
      icon: "📄"
    },
    {
      title: "数据安全",
      desc: "医疗级数据加密",
      icon: "🔒"
    }
  ];

  // 自动轮播效果
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col overflow-x-hidden">
      {/* 轮播图部分 */}
      <div className="relative min-h-[60vh] w-screen" onWheel={(e) => e.stopPropagation()}>
        <div className="absolute inset-0 flex transition-transform duration-500"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}>
          {slides.map((slide, index) => (
            <div key={index} className="flex-shrink-0 w-full h-full relative">
              <img 
                src={`/src/image/slider${index + 1}.png`} 
                alt={slide.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="relative h-full flex flex-col items-center justify-center text-white p-8">
                <motion.h2 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-4xl md:text-5xl font-bold mb-4 text-center"
                >
                  {slide.title}
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-xl md:text-2xl max-w-2xl text-center"
                >
                  {slide.desc}
                </motion.p>
              </div>
            </div>
          ))}
        </div>

        {/* 导航按钮 */}
        <button
          onClick={() => setCurrentSlide(prev => (prev - 1 + slides.length) % slides.length)}
          className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/90 p-2 rounded-full hover:bg-white text-primary-500 shadow-md hover:shadow-lg transition-all"
        >
          <FiChevronLeft size={24} />
        </button>
        <button
          onClick={() => setCurrentSlide(prev => (prev + 1) % slides.length)}
          className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/90 p-2 rounded-full hover:bg-white text-primary-500 shadow-md hover:shadow-lg transition-all"
        >
          <FiChevronRight size={24} />
        </button>

        {/* 指示器 */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-3 h-3 rounded-full transition-colors ${
                index === currentSlide ? 'bg-white' : 'bg-white/50'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 特点介绍 */}
      <div className="py-12 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-12"
          >
            核心功能
          </motion.h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition-all cursor-pointer border border-gray-200 hover:border-primary-200"
                onClick={() => setActiveFeature(index)}
              >
                <div className="text-3xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-bold text-primary-600 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* 项目介绍 */}
      <div className="py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-12"
          >
            关于瞳析
          </motion.h2>
          
          <div className="grid md:grid-cols-2 gap-8">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-white p-8 rounded-xl shadow-md hover:shadow-lg transition-all border border-gray-200 hover:border-primary-200"
            >
              <h3 className="text-2xl font-bold text-primary-600 mb-4">智能眼科诊断系统</h3>
              <p className="text-gray-600 mb-6">
                瞳析采用最新AI技术分析眼底图像，可快速检测多种常见眼疾，
                准确率高达95%，为早期诊断提供可靠支持。
              </p>
              <ul className="space-y-3">
                {['专业级诊断准确率', '30秒快速分析', '医疗数据加密'].map((item, i) => (
                  <li key={i} className="flex items-start">
                    <span className="text-green-500 mr-2">✓</span>
                    <span className="text-gray-600">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-white p-8 rounded-xl shadow-md hover:shadow-lg transition-all border border-gray-200 hover:border-primary-200"
            >
              <h3 className="text-2xl font-bold text-primary-600 mb-4">使用指南</h3>
              <ol className="list-decimal list-inside space-y-3 text-gray-600 mb-6">
                {['上传眼底图像', '等待AI分析', '查看诊断报告', '咨询专业医生'].map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <button
                className="w-full py-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl transition-all font-medium shadow-md hover:shadow-lg hover:scale-[1.02]"
                onClick={() => {
                  if (!localStorage.getItem('token')) {
                    window.location.href = '/login';
                  }
                }}
              >
                立即体验
              </button>
            </motion.div>
          </div>
        </div>
      </div>

      <FeatureDetail 
        activeFeature={activeFeature}
        onClose={() => setActiveFeature(null)}
      />
    </div>
  );
};

export default HeroSection;
