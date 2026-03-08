const express = require('express');
const { Pool } = require('pg');
const path = require('path');

const app = express();
const port = 3000;

// PostgreSQL 连接配置
const pool = new Pool({
  host: '127.0.0.1',
  port: 5432,
  database: 'newapi',
  user: 'newapi',
  password: 'newapi',
});

// 中间件
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API 路由

// 1. 获取总体统计
app.get('/api/stats/overview', async (req, res) => {
  try {
    const client = await pool.connect();
    
    // 总用户数
    const usersResult = await client.query(
      "SELECT COUNT(*) as total_users FROM users WHERE deleted_at IS NULL"
    );
    
    // 总调用次数
    const callsResult = await client.query(
      "SELECT COUNT(*) as total_calls FROM logs"
    );
    
    // 总 token 消耗
    const tokensResult = await client.query(
      "SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as total_tokens FROM logs"
    );
    
    // 总 quota 消耗
    const quotaResult = await client.query(
      "SELECT COALESCE(SUM(quota), 0) as total_quota FROM logs"
    );
    
    // 今日统计
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = Math.floor(today.getTime() / 1000);
    
    const todayCallsResult = await client.query(
      "SELECT COUNT(*) as today_calls FROM logs WHERE created_at >= $1",
      [todayTimestamp]
    );
    
    const todayTokensResult = await client.query(
      "SELECT COALESCE(SUM(prompt_tokens + completion_tokens), 0) as today_tokens FROM logs WHERE created_at >= $1",
      [todayTimestamp]
    );
    
    client.release();
    
    res.json({
      total_users: parseInt(usersResult.rows[0].total_users),
      total_calls: parseInt(callsResult.rows[0].total_calls),
      total_tokens: parseInt(tokensResult.rows[0].total_tokens),
      total_quota: parseInt(quotaResult.rows[0].total_quota),
      today_calls: parseInt(todayCallsResult.rows[0].today_calls),
      today_tokens: parseInt(todayTokensResult.rows[0].today_tokens)
    });
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// 2. 获取实时调用数据（最近1小时，按分钟分组）
app.get('/api/stats/realtime', async (req, res) => {
  try {
    const client = await pool.connect();
    
    const oneHourAgo = Math.floor(Date.now() / 1000) - 3600;
    
    const result = await client.query(`
      SELECT 
        to_timestamp(created_at)::timestamp(0) as time,
        COUNT(*) as calls,
        COALESCE(SUM(prompt_tokens + completion_tokens), 0) as tokens,
        COALESCE(SUM(quota), 0) as quota
      FROM logs 
      WHERE created_at >= $1
      GROUP BY to_timestamp(created_at)::timestamp(0)
      ORDER BY time ASC
    `, [oneHourAgo]);
    
    client.release();
    
    res.json(result.rows.map(row => ({
      time: row.time,
      calls: parseInt(row.calls),
      tokens: parseInt(row.tokens),
      quota: parseInt(row.quota)
    })));
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// 3. 按项目/分组统计
app.get('/api/stats/by-group', async (req, res) => {
  try {
    const client = await pool.connect();
    
    const result = await client.query(`
      SELECT 
        COALESCE("group", 'default') as group_name,
        COUNT(*) as calls,
        COALESCE(SUM(prompt_tokens + completion_tokens), 0) as tokens,
        COALESCE(SUM(quota), 0) as quota
      FROM logs 
      GROUP BY "group"
      ORDER BY calls DESC
    `);
    
    client.release();
    
    res.json(result.rows.map(row => ({
      group: row.group_name,
      calls: parseInt(row.calls),
      tokens: parseInt(row.tokens),
      quota: parseInt(row.quota)
    })));
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// 4. 按模型统计
app.get('/api/stats/by-model', async (req, res) => {
  try {
    const client = await pool.connect();
    
    const result = await client.query(`
      SELECT 
        COALESCE(model_name, 'unknown') as model,
        COUNT(*) as calls,
        COALESCE(SUM(prompt_tokens + completion_tokens), 0) as tokens,
        COALESCE(SUM(quota), 0) as quota
      FROM logs 
      GROUP BY model_name
      ORDER BY calls DESC
      LIMIT 10
    `);
    
    client.release();
    
    res.json(result.rows.map(row => ({
      model: row.model,
      calls: parseInt(row.calls),
      tokens: parseInt(row.tokens),
      quota: parseInt(row.quota)
    })));
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// 5. 按用户统计（Top 10）
app.get('/api/stats/by-user', async (req, res) => {
  try {
    const client = await pool.connect();
    
    const result = await client.query(`
      SELECT 
        COALESCE(username, 'unknown') as username,
        COUNT(*) as calls,
        COALESCE(SUM(prompt_tokens + completion_tokens), 0) as tokens,
        COALESCE(SUM(quota), 0) as quota
      FROM logs 
      GROUP BY username
      ORDER BY calls DESC
      LIMIT 10
    `);
    
    client.release();
    
    res.json(result.rows.map(row => ({
      username: row.username,
      calls: parseInt(row.calls),
      tokens: parseInt(row.tokens),
      quota: parseInt(row.quota)
    })));
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// 6. 最近调用记录
app.get('/api/stats/recent-logs', async (req, res) => {
  try {
    const client = await pool.connect();
    
    const result = await client.query(`
      SELECT 
        id,
        username,
        model_name,
        prompt_tokens + completion_tokens as tokens,
        quota,
        use_time,
        to_timestamp(created_at) as created_at,
        "group"
      FROM logs 
      ORDER BY created_at DESC
      LIMIT 20
    `);
    
    client.release();
    
    res.json(result.rows.map(row => ({
      id: row.id,
      username: row.username,
      model: row.model_name,
      tokens: parseInt(row.tokens),
      quota: parseInt(row.quota),
      use_time: row.use_time,
      created_at: row.created_at,
      group: row.group
    })));
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// 7. 按日期统计（最近7天）
app.get('/api/stats/by-date', async (req, res) => {
  try {
    const client = await pool.connect();
    
    const sevenDaysAgo = Math.floor(Date.now() / 1000) - 7 * 24 * 3600;
    
    const result = await client.query(`
      SELECT 
        to_timestamp(created_at)::date as date,
        COUNT(*) as calls,
        COALESCE(SUM(prompt_tokens + completion_tokens), 0) as tokens,
        COALESCE(SUM(quota), 0) as quota
      FROM logs 
      WHERE created_at >= $1
      GROUP BY to_timestamp(created_at)::date
      ORDER BY date ASC
    `, [sevenDaysAgo]);
    
    client.release();
    
    res.json(result.rows.map(row => ({
      date: row.date,
      calls: parseInt(row.calls),
      tokens: parseInt(row.tokens),
      quota: parseInt(row.quota)
    })));
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// 启动服务器
app.listen(port, () => {
  console.log(`监控服务器运行在 http://localhost:${port}`);
});
