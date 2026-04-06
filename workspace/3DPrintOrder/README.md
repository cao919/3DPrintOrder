# 3D打印订单系统

一个完整的3D打印在线报价与订单管理系统，包含前端展示和后端API。

## 项目结构

```
3DPrintOrder/
├── backend/
│   ├── 3DPrintOrder.Api/          # ASP.NET Core 8.0 Web API
│   │   ├── Controllers/
│   │   │   ├── UploadController.cs  # 文件上传接口
│   │   │   └── OrderController.cs   # 订单管理接口
│   │   ├── Models/
│   │   │   ├── PrintOrder.cs         # 订单数据模型
│   │   │   └── PricingRequest.cs     # 计价请求/响应模型
│   │   ├── Services/
│   │   │   └── PricingService.cs     # 价格计算服务
│   │   ├── Program.cs                # 程序入口 + CORS配置
│   │   └── 3DPrintOrder.Api.csproj
│   ├── 3DPrintOrder.sln
│   ├── uploads/                      # 上传文件存储目录
│   └── data/                         # 订单数据存储
│       └── orders.json
└── frontend/
    ├── index.html                    # 单页面应用入口
    ├── css/
    │   └── style.css                 # 深色科技风样式
    └── js/
        ├── app.js                    # 主应用逻辑
        └── three-viewer.js           # Three.js 3D预览组件
```

## 快速启动

### 前置要求
- [.NET 8.0 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- 现代浏览器（Chrome、Firefox、Edge、Safari）

### 1. 启动后端

```bash
cd 3DPrintOrder/backend/3DPrintOrder.Api
dotnet run --urls "http://localhost:5000"
```

后端启动后运行在 `http://localhost:5000`，提供以下API：

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/upload` | POST | 上传STL/OBJ/3MF模型文件 |
| `/api/pricing` | POST | 计算打印价格 |
| `/api/orders` | POST | 创建订单 |
| `/api/orders/{id}` | GET | 查询订单状态 |

### 2. 启动前端

直接用浏览器打开 `frontend/index.html` 即可。

> 注意：由于浏览器安全限制，建议通过本地服务器访问：
> ```bash
> cd frontend && python3 -m http.server 8080
> # 然后访问 http://localhost:8080
> ```

## 功能特性

### 前端功能
- **文件上传** - 拖拽/点击上传，支持 STL、OBJ、3MF 格式，显示上传进度
- **3D预览** - Three.js 渲染，支持旋转、缩放、平移，自动居中
- **材料选择** - PLA / ABS / 树脂 / 金属，单选卡片式
- **颜色选择** - 8种颜色，实时应用到3D模型
- **尺寸缩放** - 10%~200% 滑块调节
- **打印精度** - 低/中/高 三档
- **实时计价** - 显示材料费、工时费、难度系数、总价
- **订单提交** - 填写联系方式，确认下单
- **订单状态** - 显示5步流程（待确认→已确认→切片中→打印中→已完成）

### 定价规则
- **材料费** = 重量(g) × 材料单价
  - PLA: ¥0.5/g
  - ABS: ¥0.6/g
  - 树脂: ¥0.8/g
  - 金属: ¥5.0/g
- **工时费** = ¥50 + 体积(cm³) × ¥0.1
- **难度系数** = 质量系数 × 材料难度 × 尺寸比例（上限2.5）
- **总价** = (材料费 + 工时费) × 难度系数

## 订单状态

```
Pending   → 待确认
Confirmed → 已确认
Slicing   → 切片中
Printing  → 打印中
Completed → 已完成
Cancelled → 已取消
```

## 技术栈

- **前端**: 原生 HTML5 + CSS3 + JavaScript，Three.js 3D渲染
- **后端**: ASP.NET Core 8.0 Web API
- **存储**: JSON文件（文件元数据 + 订单数据）
- **样式**: 深色科技风 (#1a1a2e 背景 / #e94560 强调色)
