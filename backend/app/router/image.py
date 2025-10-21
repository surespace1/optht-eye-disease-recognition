from fastapi import APIRouter, File, UploadFile, HTTPException, Depends, Response, Request, Query
from fastapi.responses import FileResponse
from datetime import datetime
import os
from fastapi.responses import JSONResponse
from typing import List
from ..utils.security import get_current_user
from ..utils.SEDmodel import predict_eye_disease
from ..utils.deepseek import deepseek_chat
from ..model.user import User
import cv2
import numpy as np
from PIL import Image
import io
import base64
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from ..db.session import get_db
from ..model.history import History
from ..utils.fuission import feature_fusion
from ..utils.blance import process_image
import json
from pathlib import Path


router = APIRouter(prefix="/api/images", tags=["images"])


def save_image_to_disk(image: np.ndarray, user_id: int, analysis_id: str, filename: str, eye_type: str = None) -> str:
    """保存图片到文件系统，返回相对路径
    目录结构: {user_id}/{analysis_id}/
    图像命名:
    - 原始图像: x_right.jpg, x_left.jpg
    - 处理后图像: balance_x_right.jpg, balance_x_left.jpg
    - 融合图像: fuse_x.jpg
    """
    import os
    from ..core.config import settings
    
    # 创建用户和分析ID目录结构
    base_dir = os.path.join(settings.upload_dir, f"{user_id}/{analysis_id}")
    os.makedirs(base_dir, exist_ok=True)
    
    # 根据图像类型确定文件名
    if eye_type == 'left':
        save_name = f"{filename}_left.jpg"
    elif eye_type == 'right':
        save_name = f"{filename}_right.jpg"
    elif eye_type == "balance_left":
        save_name = f"balance_{filename}_left.jpg"
    elif eye_type == "balance_right":
        save_name = f"balance_{filename}_right.jpg"
    else:
        save_name = f"fuse_{filename}.jpg"
    
    save_path = os.path.join(base_dir, save_name)
    cv2.imwrite(save_path, image)
    return save_path


def analyze_images(image):
    # 示例分析结果
    probabilities = []
    highest_prob = 0
    highest_prob_name = ""
    reslut = predict_eye_disease(image)
    for i, (name, label, prob) in enumerate(reslut):
        if prob >= highest_prob:
            highest_prob = prob
            highest_prob_name = name
            prob =prob * 100
        probabilities.append({"disease": name, "probability": f"{prob:.4f}"})
    recommendation = deepseek_chat([highest_prob_name,
                  highest_prob,
                  reslut])
    return {
        "primary_diagnosis": highest_prob_name,
        "confidence": float(f"{highest_prob:.4f}")*100,
        "probabilities": probabilities,
        "recommendation": recommendation,
        "detailed_diagnosis": "视网膜微血管瘤形成，伴有硬性渗出...",
        "treatmentPlan": [
            "严格控制血糖",
            "定期眼底检查",
            "必要时进行激光治疗"
        ]
    }


def fuse_images(left, right):
    # 简单的图像融合示例
    alpha = 0.5
    vessel_weight = 0.3  # 血管特征权重
    disc_weight = 0.2  # 视盘特征权重
    fused = feature_fusion(left, right, alpha, vessel_weight, disc_weight)
    return fused


async def use_image(left_image, right_image, current_user: User, db: Session):
    # 读取并处理图像
    try:
        left_img = Image.open(io.BytesIO(await left_image.read()))
        right_img = Image.open(io.BytesIO(await right_image.read()))

        left_arr = process_image(np.array(left_img))
        right_arr = process_image(np.array(right_img))

        left_gray = cv2.cvtColor(left_arr, cv2.COLOR_RGB2GRAY)
        right_gray = cv2.cvtColor(right_arr, cv2.COLOR_RGB2GRAY)

        fused_image = fuse_images(left_gray, right_gray)

        analysis_result = analyze_images(fused_image)
        analysis_result = json.dumps(analysis_result, ensure_ascii=False, indent=4)
    except Exception as img_error:
        raise HTTPException(
            status_code=500,
            detail=f"图像处理错误: {str(img_error)}"
        )

    # 保存完整数据到数据库
    try:
        # 获取基础文件名(去掉_left/_right后缀)
        if "/" in left_image.filename:
            base_name = left_image.filename.rsplit('/', 1)[1].replace('_left.jpg', '')
        else:
            base_name = left_image.filename.replace('_left.jpg', '')
        history = History(
            user_id=current_user.id,
            file_name=f"{base_name}",
            image_path=f"{current_user.id}/{base_name}",  # 临时路径，后续更新
            analysis_data=analysis_result,
        )
        left_orig_path, right_orig_path, left_balanced_path, right_balanced_path, fused_path = None, None, None, None, None
        try:
            db.add(history)
            db.commit()
            db.refresh(history)

            # 使用数据库生成的id作为analysis_id
            analysis_id = str(history.id)  # 获取数据库生成的id

            # 保存所有5种图像，使用analysis_id作为目录
            left_orig_path = save_image_to_disk(np.array(left_img), current_user.id, analysis_id, base_name, 'left')
            right_orig_path = save_image_to_disk(np.array(right_img), current_user.id, analysis_id, base_name,
                                                 'right')
            left_balanced_path = save_image_to_disk(left_arr, current_user.id, analysis_id, base_name, 'balance_left')
            right_balanced_path = save_image_to_disk(right_arr, current_user.id, analysis_id, base_name,
                                                     'balance_right')
            fused_path = save_image_to_disk(fused_image, current_user.id, analysis_id, base_name)

            # 更新History记录的image_path字段
            history.image_path = f"{current_user.id}/{analysis_id}/{base_name}"
            # history.analysis_data = analysis_result
            db.commit()
            db.refresh(history)


        except SQLAlchemyError as db_error:
            db.rollback()
            # 删除已保存的图像文件
            for path in [left_orig_path, right_orig_path, left_balanced_path, right_balanced_path, fused_path]:
                if path and os.path.exists(path):
                    os.remove(path)
            raise HTTPException(
                status_code=500,
                detail=f"数据库操作失败: {str(db_error)}"
            )
        except Exception as e:
            db.rollback()
            # 删除已保存的图像文件
            for path in [left_orig_path, right_orig_path, left_balanced_path, right_balanced_path, fused_path]:
                if path and os.path.exists(path):
                    os.remove(path)
            raise HTTPException(
                status_code=500,
                detail=f"保存图像失败: {str(e)}"
            )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"记录创建失败: {str(e)}"
        )

    return analysis_id


@router.post("/upload")
async def upload_images(
        left_image: UploadFile = File(...),
        right_image: UploadFile = File(...),
        db: Session = Depends(get_db),
        current_user: User = Depends(get_current_user)
):
    try:
        analysis_id = await use_image(left_image, right_image, current_user, db)
        return JSONResponse({
            "status": "success",
            "data":
                {
            "analysis_id": analysis_id,
            }
        })
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"服务器内部错误: {str(e)}"
        )


@router.post("/batch-upload")
async def batch_upload(
    images: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    analysis_pairs = []
    success_pairs = 0
    error_messages = []
    
    # 验证文件数量是否为偶数（带更友好的错误信息）
    if len(images) % 2 != 0:
        return JSONResponse(
            status_code=400,
            content={
                "status": "error",
                "message": f"检测到{len(images)}个文件（必须为偶数），请确保包含成对的左右眼图像",
                "required_format": "文件名应以_left.jpg和_right.jpg结尾"
            }
        )
    
    # 按文件名排序
    sorted_files = sorted(images, key=lambda f: f.filename)

    try:
        # 两两配对处理
        for i in range(0, len(sorted_files), 2):
            left_file = sorted_files[i]
            right_file = sorted_files[i+1]
            # 验证文件名格式
            if not left_file.filename.endswith("_left.jpg") or \
               not right_file.filename.endswith("_right.jpg"):
                error_messages.append(f"文件 {left_file.filename} 和 {right_file.filename} 命名格式不正确")
                continue
                
            # 验证配对文件名一致性
            base_name = left_file.filename.rsplit("_left.jpg", 1)[0]
            if not right_file.filename.startswith(base_name):
                error_messages.append(f"文件 {left_file.filename} 和 {right_file.filename} 不匹配")
                continue
            
            try:
                await use_image(left_file, right_file, current_user, db)
                
            except Exception as e:
                error_messages.append(f"处理 {base_name} 配对时出错: {str(e)}")
                
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"status": "error", "message": f"服务器错误: {str(e)}"}
        )

    # 生成分析报告
    analysis_reports = []
    histories = db.query(History).filter(History.user_id == current_user.id).all()
    for history in histories:
        analysis_reports.append({
            "pair_id": history.id,
            "diagnosis": history.analysis_data.get("primary_diagnosis", "未分析"),
            "confidence": history.analysis_data.get("confidence", 0),
            "recommendation": history.analysis_data.get("recommendation", "无建议")
        })

    return JSONResponse({
        "status": "success",
        "analysis_pairs": analysis_pairs,
        "statistics": {
            "total_pairs": len(sorted_files)//2,
            "success_pairs": success_pairs,
            "failed_pairs": len(error_messages)
        },
        "errors": error_messages,
        "analysis_reports": analysis_reports,
        "message": f"成功处理 {success_pairs} 对图像，失败 {len(error_messages)} 对"
    })


@router.get("/analysis/{id}")
async def get_analysis(
    id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    print(id)
    # # 再检查用户权限
    history = db.query(History)\
        .filter(History.user_id == current_user.id,History.id == id)\
        .first()

    BASE_DIR = Path(__file__).resolve().parent.parent.parent  # 根据你的项目结构调整
    IMAGE_BASE_DIR = os.path.join(BASE_DIR, "uploads")

    try:
    # 解析image_path格式: left_orig,right_orig,left_balanced,right_balanced,fused
        paths = history.image_path.rsplit('/', 1)[0]
        file_name = history.file_name

        left_orig_path =f"{IMAGE_BASE_DIR}/{paths}/{file_name}_left.jpg"
        right_orig_path= f"{IMAGE_BASE_DIR}/{paths}/{file_name}_right.jpg"
        left_balanced_path=f"{IMAGE_BASE_DIR}/{paths}/balance_{file_name}_left.jpg"
        right_balanced_path= f"{IMAGE_BASE_DIR}/{paths}/balance_{file_name}_right.jpg"
        fused_path =f"{IMAGE_BASE_DIR}/{paths}/fuse_{file_name}.jpg"

        # 生成图像URL
        def get_image_url(path):
            if not os.path.exists(path):
                raise HTTPException(
                    status_code=404,
                    detail=f"Image not found: {os.path.basename(path)}"
                )
            try:
                filename = os.path.basename(path)
                return f"/uploads/{current_user.id}/{id}/{filename}"
            except Exception as e:
                raise HTTPException(
                    status_code=500,
                    detail=f"Failed to generate image URL: {str(e)}"
                )

        # 生成图像URL
        def get_image_url(path):
            if not os.path.exists(path):
                raise HTTPException(
                    status_code=404,
                    detail=f"Image not found: {os.path.basename(path)}"
                )
            try:
                filename = os.path.basename(path)
                base_url = str(request.base_url)
                # 移除末尾的/以避免双斜杠
                base_url = base_url[:-1] if base_url.endswith('/') else base_url
                return f"{base_url}/api/images/file/{current_user.id}/{id}/{filename}"
            except Exception as e:
                raise HTTPException(
                    status_code=500,
                    detail=f"Failed to generate image URL: {str(e)}"
                )

        return JSONResponse({
            "status": "success",
            "data": {
            "images": {
                    "original_left": f"/api/images/file/{current_user.id}/{history.id}/{file_name}_left.jpg",
                    "original_right": f"/api/images/file/{current_user.id}/{history.id}/{file_name}_right.jpg",
                    "balanced_left": f"/api/images/file/{current_user.id}/{history.id}/balance_{file_name}_left.jpg",
                    "balanced_right": f"/api/images/file/{current_user.id}/{history.id}/balance_{file_name}_right.jpg",
                    "fused": f"/api/images/file/{current_user.id}/{history.id}/fuse_{file_name}.jpg"
                },
                "analysis": {
                    "primary_diagnosis": json.loads(history.analysis_data).get("primary_diagnosis", "未分析"),
                    "confidence": json.loads(history.analysis_data).get("confidence", 0),
                    "probabilities": json.loads(history.analysis_data).get("probabilities", []),
                    "recommendation": json.loads(history.analysis_data).get("recommendation", "无建议"),
                    "detailed_diagnosis": json.loads(history.analysis_data).get("detailed_diagnosis", ""),
                    "treatmentPlan": json.loads(history.analysis_data).get("treatmentPlan", ""),
                }
            }
        })
    except FileNotFoundError as e:
        raise HTTPException(
            status_code=404,
            detail=f"Image file not found: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to read image files: {str(e)}"
        )


@router.get("/file/{user_id}/{analysis_id}/{filename}")
async def get_image_file(
    user_id: int,
    analysis_id: str,
    filename: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    quality: int = Query(90, ge=1, le=100, description="JPEG质量参数(1-100)"),
    format: str = Query("jpg", description="输出格式(jpg/png/webp)")
):
    """直接返回图片文件流，支持缓存控制和格式转换"""
    # 强制认证并验证图像所有权
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="无权访问此资源")
    
    try:
        from ..core.config import settings
        file_path = os.path.join(
            settings.upload_dir, 
            f"{user_id}/{analysis_id}/{filename}"
        )
        
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="Image not found")

        # 支持格式转换
        ext = os.path.splitext(filename)[1].lower()
        if format.lower() in ['webp', 'png', 'jpg'] and ext in ['.jpg', '.jpeg', '.png']:
            # 读取并转换图像格式
            img = cv2.imread(file_path)
            _, encoded_img = cv2.imencode(f'.{format}', img, [
                int(cv2.IMWRITE_JPEG_QUALITY), quality,
                int(cv2.IMWRITE_WEBP_QUALITY), quality
            ])
            img_bytes = encoded_img.tobytes()
            media_type = f"image/{format}"
            return Response(content=img_bytes, media_type=media_type)
        
        # 获取文件状态信息
        stat_result = os.stat(file_path)
        last_modified = datetime.fromtimestamp(stat_result.st_mtime)
        
        # 检查If-Modified-Since头
        if 'if-modified-since' in request.headers:
            if_modified_since = datetime.strptime(
                request.headers['if-modified-since'], 
                '%a, %d %b %Y %H:%M:%S GMT'
            )
            if last_modified <= if_modified_since:
                return Response(status_code=304)
        
        # 设置缓存头
        headers = {
            "Cache-Control": "public, max-age=86400",  # 24小时缓存
            "Last-Modified": last_modified.strftime('%a, %d %b %Y %H:%M:%S GMT'),
            "ETag": f'"{stat_result.st_mtime}-{stat_result.st_size}"'
        }
        
        # 如果是处理结果图像，缩短缓存时间
        if filename.startswith(('balance_', 'fuse_')):
            headers["Cache-Control"] = "public, max-age=3600"  # 1小时
        
        # 检查文件扩展名确定内容类型
        ext = os.path.splitext(filename)[1].lower()
        media_type = f"image/{ext[1:]}" if ext in ['.jpg', '.jpeg', '.png', '.gif'] else 'application/octet-stream'
        
        return FileResponse(
            file_path,
            headers=headers,
            media_type=media_type
        )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to read image file: {str(e)}"
        )


@router.delete("/analysis/{id}")
async def delete_analysis(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """删除分析报告及其关联的图像文件"""
    from ..core.config import settings
    import shutil
    
    # 获取报告记录
    history = db.query(History)\
        .filter(History.id == id, History.user_id == current_user.id)\
        .first()
    
    if not history:
        raise HTTPException(
            status_code=404,
            detail="报告不存在或无权删除"
        )
    
    try:
        # 构建图像目录路径
        image_dir = os.path.join(
            settings.upload_dir,
            f"{current_user.id}/{id}"
        )

        # 删除数据库记录
        db.delete(history)
        db.commit()

        # 删除图像目录
        if os.path.exists(image_dir):
            shutil.rmtree(image_dir)

        return JSONResponse({
            "status": "success",
            "message": "报告删除成功"
        })
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"删除报告失败: {str(e)}"
        )


@router.get("/history")
async def get_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        histories = db.query(History)\
            .filter(History.user_id == current_user.id)\
            .order_by(History.analysis_time.desc())\
            .all()
        return JSONResponse({
            "status": "success",
            "data": [{
                "id": h.id,
                "file_name": str(h.file_name),
                "analysis_time": h.analysis_time.astimezone().strftime("%Y-%m-%dT%H:%M:%S"),
                "result": json.loads(h.analysis_data).get("primary_diagnosis", "未分析"),
                "confidence": json.loads(h.analysis_data).get("confidence", 0),
                "details": json.loads(h.analysis_data).get("detailed_diagnosis", ""),
            } for h in histories]
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
