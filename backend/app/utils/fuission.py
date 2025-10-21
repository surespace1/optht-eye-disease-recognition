import cv2
import numpy as np
import os


def extract_vessels(image):
    """
    提取眼底图像中的血管特征
    """
    # 使用形态学操作增强血管
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    enhanced = cv2.morphologyEx(image, cv2.MORPH_OPEN, kernel)
    enhanced = cv2.morphologyEx(enhanced, cv2.MORPH_CLOSE, kernel)

    # 使用自适应阈值分割血管
    vessels = cv2.adaptiveThreshold(enhanced, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
    return vessels


def extract_optic_disc(image):
    """
    提取视盘区域
    """
    # 假设视盘区域较亮，使用阈值分割
    _, disc_mask = cv2.threshold(image, 180, 255, cv2.THRESH_BINARY)
    return disc_mask


def feature_fusion(image1, image2, alpha=0.5, vessel_weight=0.3, disc_weight=0.2):
    """
    基于特征的图像融合
    """
    # 确保图像大小一致
    if image1.shape != image2.shape:
        min_height = min(image1.shape[0], image2.shape[0])
        min_width = min(image1.shape[1], image2.shape[1])
        image1 = cv2.resize(image1, (min_width, min_height))
        image2 = cv2.resize(image2, (min_width, min_height))

    # 提取血管特征
    vessels1 = extract_vessels(image1)
    vessels2 = extract_vessels(image2)

    # 提取视盘特征
    disc1 = extract_optic_disc(image1)
    disc2 = extract_optic_disc(image2)

    # 融合血管特征
    fused_vessels = cv2.addWeighted(vessels1, alpha, vessels2, 1 - alpha, 0)

    # 融合视盘特征
    fused_disc = cv2.addWeighted(disc1, alpha, disc2, 1 - alpha, 0)

    # 融合原始图像
    fused_image = cv2.addWeighted(image1, alpha, image2, 1 - alpha, 0)

    # 将血管特征和视盘特征与原始融合图像结合
    final_fused_image = cv2.addWeighted(fused_image, 1 - vessel_weight - disc_weight,
                                        fused_vessels, vessel_weight, 0)
    final_fused_image = cv2.addWeighted(final_fused_image, 1 - disc_weight,
                                        fused_disc, disc_weight, 0)
    return final_fused_image


def process_image_pairs(folder_path, save_folder, alpha=0.5, vessel_weight=0.3, disc_weight=0.2):
    """
    处理文件夹中的图像对
    """
    if not os.path.exists(save_folder):
        os.makedirs(save_folder)

    files = os.listdir(folder_path)
    left_images = sorted([f for f in files if "left" in f])
    right_images = sorted([f for f in files if "right" in f])

    if len(left_images) != len(right_images):
        raise ValueError("左右眼图像数量不匹配！")

    for left_image, right_image in zip(left_images, right_images):
        image_id = left_image.split("_")[0]

        left_path = os.path.join(folder_path, left_image)
        right_path = os.path.join(folder_path, right_image)
        left_img = cv2.imread(left_path, cv2.IMREAD_GRAYSCALE)
        right_img = cv2.imread(right_path, cv2.IMREAD_GRAYSCALE)

        if left_img is None or right_img is None:
            print(f"无法加载图像：{left_image} 或 {right_image}")
            continue

        fused_img = feature_fusion(left_img, right_img, alpha, vessel_weight, disc_weight)
        save_path = os.path.join(save_folder, f"{image_id}.jpg")
        cv2.imwrite(save_path, fused_img)
        print(f"保存融合图像：{save_path}")


if __name__ == "__main__":
    left_path = r"/home/ai/python/optht/test_left.jpg"
    right_path = r"/home/ai/python/optht/test_right.jpg"
    


    left_img = cv2.imread(left_path, cv2.IMREAD_GRAYSCALE)
    right_img = cv2.imread(right_path, cv2.IMREAD_GRAYSCALE)
    print(type(left_img))
    alpha = 0.5
    vessel_weight = 0.3  # 血管特征权重
    disc_weight = 0.2    # 视盘特征权重
    feature_fusion(left_img, right_img, alpha, vessel_weight, disc_weight)
    # process_image_pairs(folder_path, save_folder, alpha, vessel_weight, disc_weight)
    print("图像融合完成！")