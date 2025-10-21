import os
import cv2
import numpy as np
# 处理tqdm导入的兼容性
try:
    from tqdm import tqdm
except ImportError:
    print("未检测到tqdm模块，进度条功能将不可用。建议安装：pip install tqdm")
    def tqdm(iterable, **kwargs):
        return iterable

def gamma_correction(image, gamma=1.0):
    """支持多通道图像的Gamma校正"""
    if image.dtype != np.uint8:
        image = image.astype(np.uint8)
    
    invGamma = 1.0 / gamma
    table = np.array(
        [((i / 255.0) ** invGamma) * 255 for i in np.arange(256)]
    ).astype("uint8")
    return cv2.LUT(image, table)

def get_histogram(image):
    """处理单通道和多通道图像的直方图计算"""
    if len(image.shape) == 3:
        gray_image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray_image = image
    return cv2.calcHist([gray_image], [0], None, [256], [0, 256])

def is_brightness_balanced(hist, 
                           lower_thresh=0.05, 
                           upper_thresh=0.95, 
                           dark_level=50, 
                           bright_level=200):
    """改进的亮度平衡判断逻辑"""
    if dark_level < 0 or dark_level > 255 or bright_level < 0 or bright_level > 255:
        raise ValueError("dark_level 和 bright_level 必须在 [0, 255] 范围内")
    
    cdf = np.cumsum(hist) / np.sum(hist)
    return not (cdf[dark_level] < lower_thresh or cdf[bright_level] > upper_thresh)


def process_image(img, gamma=1.5):
    """封装单张图像处理逻辑"""
    try:

        if len(img.shape) == 2:  # 单通道灰度图像
            gray_image = img
        elif img.shape[2] == 4:
            gray_image = cv2.cvtColor(img, cv2.COLOR_BGRA2GRAY)
        else:
            gray_image = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        hist = get_histogram(gray_image)
        return gamma_correction(img, gamma) if not is_brightness_balanced(hist) else img
    except Exception as e:
        # print(f"处理 {os.path.basename(img_path)} 时出错: {type(e).__name__}: {str(e)}")
        return None
    
def process_folder(input_folder, output_folder, gamma=1.5):
    """处理整个文件夹"""
    os.makedirs(output_folder, exist_ok=True)
    
    # 支持的文件格式
    valid_exts = {'.jpg', '.jpeg', '.png', '.bmp', '.tiff', '.webp'}
    
    # 递归遍历所有文件
    file_list = []
    for root, dirs, files in os.walk(input_folder):
        for f in files:
            if os.path.splitext(f)[1].lower() in valid_exts:
                file_list.append(os.path.join(root, f))

    # 处理进度跟踪
    success_count = 0
    for img_path in tqdm(file_list, desc="处理进度"):
        try:
            # 处理并保存图像
            result = process_image(img_path, gamma)
            if result is None:
                continue

            # 保持原始目录结构
            rel_path = os.path.relpath(img_path, input_folder)
            rel_path = os.path.normpath(rel_path)  # 规范化路径
            output_path = os.path.join(output_folder, rel_path)
            os.makedirs(os.path.dirname(output_path), exist_ok=True)

            # 处理中文路径保存
            ext = os.path.splitext(output_path)[1]
            _, buf = cv2.imencode(ext, result)
            with open(output_path, 'wb') as f:
                f.write(buf.tobytes())
            
            success_count += 1
        except Exception as e:
            print(f"处理 {os.path.basename(img_path)} 失败: {type(e).__name__}: {str(e)}")

    print(f"\n处理完成！成功处理 {success_count}/{len(file_list)} 张图片")
    print(f"输出目录: {os.path.abspath(output_folder)}")

if __name__ == "__main__":
    # 配置参数
    # input_folder = r"D:\【A07】基于眼底医学影像的眼科疾病智能诊断系统【诚迈科技】训练集及标注\训练集及标注\Training_Dataset"  # 输入路径
    # output_folder = r"D:\3\Corrected_Dataset2"  # 输出路径
    input_image = r"/home/ai/python/optht/test_left.jpg"
    input_img = cv2.imread(input_image, cv2.IMREAD_GRAYSCALE)
    gamma_value = 1.5  # 可调整的gamma参数
    ai = process_image(input_img,gamma_value)
    print(type(ai))
    # process_folder(input_folder, output_folder, gamma_value)