import { motion } from 'framer-motion';
import { useEffect } from 'react';

const featureDetails = [
  {
    title: "智能诊断",
    description: "基于深度学习算法，准确识别多种眼底病变",
    icon: "🔍",
    benefits: [
      "准确率高达98%",
      "支持20+种常见眼底疾病",
      "实时分析反馈"
    ]
  },
  {
    title: "快速分析", 
    description: "极速处理眼底图像，30秒内生成诊断报告",
    icon: "⚡",
    benefits: [
      "平均处理时间25秒",
      "支持批量上传分析",
      "自动生成可视化报告"
    ]
  },
  {
    title: "报告生成",
    description: "自动生成专业级诊断报告，便于医患沟通",
    icon: "📄",
    benefits: [
      "多格式导出(PDF/Word)",
      "自定义报告模板",
      "历史报告归档"
    ]
  },
  {
    title: "数据安全",
    description: "医疗级数据加密保护，确保患者隐私",
    icon: "🔒",
    benefits: [
      "HIPAA合规加密",
      "双重身份验证",
      "审计日志追踪"
    ]
  }
];

export default function FeatureDetail({ activeFeature, onClose }) {
  useEffect(() => {
    if (activeFeature !== null) {
      console.log('Setting overflow hidden');
      document.body.style.overflow = 'hidden';
    }
    return () => {
      console.log('Resetting overflow');
      document.body.style.overflow = 'auto';
    };
  }, [activeFeature]);

  if (activeFeature === null) return null;

  const feature = featureDetails[activeFeature];

  return (
    <motion.div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div 
        className="relative w-4/5 max-w-3xl bg-gradient-to-br from-primary-700 to-primary-600 rounded-2xl p-8 shadow-2xl"
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 50, opacity: 0 }}
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-white hover:text-primary-300 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="flex items-start space-x-6">
          <div className="text-6xl">{feature.icon}</div>
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">{feature.title}</h2>
            <p className="text-[#E6F2FF] mb-6">{feature.description}</p>
            
            <div className="space-y-3">
              {feature.benefits.map((benefit, i) => (
                <div key={i} className="flex items-start">
                  <div className="text-primary-300 mr-2">✓</div>
                  <span className="text-white">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <button 
            onClick={onClose}
            className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-lg transition-colors"
          >
            了解详情
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
