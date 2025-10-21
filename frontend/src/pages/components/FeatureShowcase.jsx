import Slider from 'react-slick';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';

export default function FeatureShowcase() {
  const settings = {
    dots: true,
    infinite: true,
    speed: 800,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 4000,
    cssEase: "cubic-bezier(0.68, -0.55, 0.265, 1.55)",
    centerMode: true,
    centerPadding: "0",
    focusOnSelect: true,
    arrows: true,
    fade: true,
    pauseOnHover: true,
    responsive: [
      {
        breakpoint: 1024,
        settings: {
          arrows: false
        }
      }
    ]
  };

  const features = [
    {
      title: "智能诊断",
      description: "利用深度学习算法，快速准确地分析眼底图像，识别多种眼部疾病。"
    },
    {
      title: "报告生成", 
      description: "自动生成详细的诊断报告，包含疾病分析、治疗建议等信息。"
    },
    {
      title: "数据安全",
      description: "采用先进的加密技术，确保患者数据的安全性和隐私性。"
    }
  ];

  return (
    <div className="mt-20">
      <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">系统功能</h2>
      
      <div className="max-w-6xl mx-auto px-4">
        <Slider {...settings}>
          {features.map((feature, index) => (
            <div key={index} className="px-4">
              <div className="bg-white rounded-xl shadow-2xl border-2 border-blue-200 p-10 transform transition-all duration-700 hover:scale-[1.02] hover:shadow-3xl">
                <h3 className="text-2xl font-bold text-gray-900 text-center">{feature.title}</h3>
                <p className="mt-6 text-gray-600 text-lg text-center">{feature.description}</p>
              </div>
            </div>
          ))}
        </Slider>
      </div>

      <div className="mt-20 bg-white rounded-xl shadow-lg border border-blue-100 p-8">
        <h2 className="text-3xl font-bold text-gray-900 text-center">快速开始</h2>
        <div className="mt-8 space-y-6">
          <div className="flex items-start">
            <div className="ml-3">
              <p className="text-lg font-medium text-gray-900">注册账户</p>
              <p className="mt-2 text-gray-600">
                创建一个新账户以访问所有功能。
              </p>
            </div>
          </div>
          <div className="flex items-start">
            <div className="ml-3">
              <p className="text-lg font-medium text-gray-900">上传图像</p>
              <p className="mt-2 text-gray-600">
                上传您的眼底医学图像以进行分析。
              </p>
            </div>
          </div>
          <div className="flex items-start">
            <div className="ml-3">
              <p className="text-lg font-medium text-gray-900">获取结果</p>
              <p className="mt-2 text-gray-600">
                查看详细的诊断报告和治疗建议。
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-20">
        <h2 className="text-3xl font-bold text-gray-900 text-center">联系我们</h2>
        <div className="mt-8 bg-white rounded-xl shadow-lg border border-blue-100 p-6">
          <p className="text-center text-gray-600">
            如有任何问题，请发送邮件至 2874105454@qq.com
          </p>
        </div>
      </div>
    </div>
  );
}
