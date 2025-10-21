# 项目介绍
OPTHT，眼疾识别是系统。

# 运行



1. conda环境安装

``` bash
cd backend
conda create -n opyht python=3.11 -y
```

2. 安装依赖

``` bash
pip install -r requirements.txt
```
3. 修改文件路径
*backend/app/core/config.py*中，修改如下部分：

```python
class Config:
    env_file = r"/home/ai/PycharmProjects/optht/backend/.env"
```

请修改为自己的.env文件路径。

env文件配置如下：
```env
# 数据库连接
DATABASE_URL=数据库+pymysql://用户名:密码@IP地址:端口/连接的数据库名

# 邮箱验证码功能
SMTP_USER=xxx.@gemainl.com
SMTP_PASSWORD=密钥
EMAIL_FROM=xxx.@gemainl.com

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
```
ai部分：
backend/app/utils/deepseek.py文件中的api请修改为自己的api.

4. 运行后端项目

``` bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

运行成功后，访问：http://127.0.0.1:8000/docs，
可以看见如下界面，表示后端运行成功。

![alt text](image/image.png)

5. 安装前端依赖

请提前安装号node.js和npm

``` bash
cd frotend
npm install
```
6. 运行前端项目
``` bash
npm run dev
```

运行成功后，访问：http://127.0.0.1:5173/，
可以看见如下界面，表示前端运行成功。

![alt text](image/image1.png)