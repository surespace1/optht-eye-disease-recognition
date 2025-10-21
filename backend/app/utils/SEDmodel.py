import os
import argparse
import numpy as np
import torch
import cv2
import albumentations as A
from albumentations.pytorch import ToTensorV2

import torch.nn as nn
import torch.nn.functional as F
from torchvision import models

model_path = "/home/ai/python/optht/backend/app/utils/best_model.pth"


class SELayer(nn.Module):
    """
    SE模块实现 - 通道注意力机制
    """

    def __init__(self, channel, reduction=16):
        super(SELayer, self).__init__()
        self.avg_pool = nn.AdaptiveAvgPool2d(1)
        self.fc = nn.Sequential(
            nn.Linear(channel, channel // reduction, bias=False),
            nn.ReLU(inplace=True),
            nn.Linear(channel // reduction, channel, bias=False),
            nn.Sigmoid()
        )

    def forward(self, x):
        b, c, _, _ = x.size()
        y = self.avg_pool(x).view(b, c)
        y = self.fc(y).view(b, c, 1, 1)
        return x * y.expand_as(x)


class SEDenseNet121(nn.Module):
    """
    基于DenseNet-121的SE模型，用于多标签眼疾分类
    """

    def __init__(self, num_classes=8, pretrained=True):
        super(SEDenseNet121, self).__init__()

        densenet = models.densenet121(pretrained=pretrained)

        self.features = densenet.features

        channels = [256, 512, 1024, 1024]
        self.se = SELayer(1024)

        # 分类器
        self.classifier = nn.Sequential(
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Dropout(0.5),
            nn.Linear(1024, num_classes)
        )

    def forward(self, x):
        features = self.features(x)
        features = self.se(features)

        out = self.classifier(features)

        return out


class SEDenseNet121Improved(nn.Module):
    """
    改进版的SEDenseNet121，在每个DenseBlock后都添加SE模块
    """

    def __init__(self, num_classes=8, pretrained=True):
        super(SEDenseNet121Improved, self).__init__()

        densenet = models.densenet121(pretrained=pretrained)

        self.conv0 = densenet.features.conv0
        self.norm0 = densenet.features.norm0
        self.relu0 = densenet.features.relu0
        self.pool0 = densenet.features.pool0

        # DenseBlock 1 + SE
        self.denseblock1 = densenet.features.denseblock1
        self.se1 = SELayer(256)
        self.transition1 = densenet.features.transition1

        # DenseBlock 2 + SE
        self.denseblock2 = densenet.features.denseblock2
        self.se2 = SELayer(512)
        self.transition2 = densenet.features.transition2

        # DenseBlock 3 + SE
        self.denseblock3 = densenet.features.denseblock3
        self.se3 = SELayer(1024)
        self.transition3 = densenet.features.transition3

        # DenseBlock 4 + SE
        self.denseblock4 = densenet.features.denseblock4
        self.se4 = SELayer(1024)
        self.norm5 = densenet.features.norm5

        # 分类器
        self.classifier = nn.Sequential(
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Dropout(0.5),
            nn.Linear(1024, num_classes)
        )

    def forward(self, x):
        # 初始特征提取
        x = self.conv0(x)
        x = self.norm0(x)
        x = self.relu0(x)
        x = self.pool0(x)

        # DenseBlock 1 + SE
        x = self.denseblock1(x)
        x = self.se1(x)
        x = self.transition1(x)

        # DenseBlock 2 + SE
        x = self.denseblock2(x)
        x = self.se2(x)
        x = self.transition2(x)

        # DenseBlock 3 + SE
        x = self.denseblock3(x)
        x = self.se3(x)
        x = self.transition3(x)

        # DenseBlock 4 + SE
        x = self.denseblock4(x)
        x = self.se4(x)
        x = self.norm5(x)

        # 分类
        out = self.classifier(x)

        return out


def get_transforms(img_size=224):
    return A.Compose([
        A.Resize(img_size, img_size),
        A.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225],
        ),
        ToTensorV2(),
    ])


device = "cuda"
device = torch.device(device if torch.cuda.is_available() else "cpu")
print(f"使用设备: {device}")

# 标签列名和对应的疾病名称
label_cols = ['N', 'D', 'G', 'C', 'A', 'H', 'M', 'O']
label_names = ['正常', '糖尿病', '青光眼', '白内障', 'AMD', '高血压', '近视', '其他疾病/异常']

model = SEDenseNet121Improved(num_classes=len(label_cols), pretrained=False)
model = model.to(device)

# 加载模型权重
checkpoint = torch.load(model_path, map_location=device)
model.load_state_dict(checkpoint["model_state_dict"])
model.eval()


def predict_eye_disease(image_path, img_size=224):

    # 读取图像
    try:

        image = cv2.cvtColor(image_path, cv2.COLOR_BGR2RGB)
    except Exception as e:
        print(f"读取图像时出错: {e}")
        return None, None

    # 应用转换
    transform = get_transforms(img_size=224)
    transformed = transform(image=image)
    image_tensor = transformed["image"].unsqueeze(0).to(device)

    # 预测
    with torch.no_grad():
        outputs = model(image_tensor)
        probs = torch.sigmoid(outputs).cpu().numpy()[0]

    # 获取预测标签（可能有多个）
    threshold = 0.5
    predicted_labels = (probs >= threshold).astype(int)
    return zip(label_names, predicted_labels, probs)


def main():
    image_path = "fuse_20.jpg"

    # 预测图像
    result = predict_eye_disease(image_path)
    for i, (name, label, prob) in enumerate(result):
        status = "阳性" if label == 1 else "阴性"
        print(f"{name}: {prob:.4f} ({status})")
    return


if __name__ == "__main__":
    main()
