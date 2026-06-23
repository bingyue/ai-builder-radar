-- AIBuilderRadar 数据库结构
-- 在 Supabase SQL Editor 中执行此文件

-- 活动表
CREATE TABLE IF NOT EXISTS events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('hackathon', 'startup_competition', 'conference', 'opportunity', 'case_study')),
  region TEXT NOT NULL CHECK (region IN ('domestic', 'overseas', 'global')),
  audience TEXT[] NOT NULL DEFAULT '{}',
  organizer TEXT NOT NULL,
  description TEXT NOT NULL,
  content TEXT,
  location TEXT NOT NULL,
  is_online BOOLEAN DEFAULT false,
  start_date DATE NOT NULL,
  end_date DATE,
  registration_deadline DATE NOT NULL,
  registration_url TEXT NOT NULL,
  prize TEXT,
  resources TEXT,
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  tags TEXT[] DEFAULT '{}',
  recommendation_score INTEGER DEFAULT 3 CHECK (recommendation_score BETWEEN 1 AND 5),
  editor_note TEXT,
  featured BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'ended')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 订阅表
CREATE TABLE IF NOT EXISTS subscribers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  channel TEXT DEFAULT 'email' CHECK (channel IN ('email', 'wechat', 'feishu')),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 活动提交表（用户提交待审核）
CREATE TABLE IF NOT EXISTS event_submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  region TEXT,
  registration_deadline DATE,
  start_date DATE,
  registration_url TEXT,
  description TEXT,
  contact TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 自动更新 updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 索引
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
CREATE INDEX IF NOT EXISTS idx_events_region ON events(region);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_featured ON events(featured);
CREATE INDEX IF NOT EXISTS idx_events_registration_deadline ON events(registration_deadline);
CREATE INDEX IF NOT EXISTS idx_events_slug ON events(slug);

-- 启用行级安全（RLS）
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_submissions ENABLE ROW LEVEL SECURITY;

-- 公开读权限（活动列表任何人可读）
CREATE POLICY "Public can read events" ON events FOR SELECT USING (true);

-- 任何人可提交订阅
CREATE POLICY "Anyone can subscribe" ON subscribers FOR INSERT WITH CHECK (true);

-- 任何人可提交活动
CREATE POLICY "Anyone can submit events" ON event_submissions FOR INSERT WITH CHECK (true);
