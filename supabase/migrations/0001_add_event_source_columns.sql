-- 为自动采集补充来源字段，用于跨轮次去重与溯源。
-- 在 Supabase SQL Editor 中执行；已有数据不受影响（人工录入的活动 source 为 NULL）。

ALTER TABLE events ADD COLUMN IF NOT EXISTS source TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS source_id TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS source_url TEXT;

-- 同一信息源内的同一活动只保留一条。
--
-- 这里刻意不加 WHERE 谓词：采集器用 upsert(onConflict: 'source,source_id') 写入，
-- 而 Postgres 的 ON CONFLICT 无法把部分唯一索引作为仲裁索引，
-- 加了谓词会在运行时报 "no unique or exclusion constraint matching the ON CONFLICT specification"。
--
-- 完整唯一索引对人工录入无影响：Postgres 的唯一索引视 NULL 之间互不相等，
-- 因此 source 为 NULL 的人工活动可以有任意多条。
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_source_identity
  ON events (source, source_id);

-- 按来源查询已有记录（采集时用于比对）
CREATE INDEX IF NOT EXISTS idx_events_source ON events (source);

-- 跨来源去重依赖规范化后的活动主页地址
CREATE INDEX IF NOT EXISTS idx_events_source_url ON events (source_url);
