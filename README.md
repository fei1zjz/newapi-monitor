# NewAPI Monitor

NewAPI 实时监控面板 - 基于 PostgreSQL 的 API 调用监控系统

## 功能特性

- 📊 **概览面板**: 总用户数、总调用次数、总 Token 消耗、总 Quota 消耗、今日统计
- 📈 **实时趋势**: 最近1小时的调用次数和 Token 消耗趋势图
- 📅 **每日统计**: 近7天的调用和 Token 柱状图
- 🏷️ **分组统计**: 按项目/分组统计调用情况（饼图 + 表格）
- 🤖 **模型统计**: 各模型使用情况的横向柱状图
- 🏆 **用户排行**: Top 10 用户调用排行表
- 📝 **实时日志**: 最近20条调用记录

## 技术栈

- **后端**: Node.js + Express + PostgreSQL
- **前端**: 原生 HTML + Chart.js 图表
- **自动刷新**: 每30秒自动更新数据

## 安装部署

### 1. 克隆仓库

```bash
git clone https://github.com/yourusername/newapi-monitor.git
cd newapi-monitor
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置数据库

确保 PostgreSQL 数据库已运行，并包含 newapi 数据库：

- 数据库名: `newapi`
- 用户名: `newapi`
- 密码: `newapi`
- 主机: `localhost` (127.0.0.1)
- 端口: `5432`

如需修改数据库配置，请编辑 `server.js` 中的连接配置：

```javascript
const pool = new Pool({
  host: '127.0.0.1',
  port: 5432,
  database: 'newapi',
  user: 'newapi',
  password: 'newapi',
});
```

### 4. 启动服务

```bash
npm start
```

服务将在 http://localhost:3000 运行

## API 接口

| 接口 | 说明 |
|------|------|
| `GET /api/stats/overview` | 总体统计数据 |
| `GET /api/stats/realtime` | 实时调用数据（最近1小时） |
| `GET /api/stats/by-group` | 按分组统计 |
| `GET /api/stats/by-model` | 按模型统计 |
| `GET /api/stats/by-user` | 用户调用排行 |
| `GET /api/stats/by-date` | 按日期统计（最近7天） |
| `GET /api/stats/recent-logs` | 最近调用记录 |

## 数据库表结构

监控面板依赖以下数据表：

- `users` - 用户表
- `logs` - API 调用日志表
- `tokens` - Token 表

## 界面预览

监控面板采用深色主题设计，包含：
- 6个概览统计卡片
- 4个图表（实时趋势、每日统计、分组饼图、模型排行）
- 2个数据表格（用户排行、分组详情）
- 实时日志列表

## 自动刷新

页面每30秒自动刷新数据，也可点击右下角的刷新按钮手动更新。

## License

MIT
