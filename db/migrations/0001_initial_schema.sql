CREATE TABLE IF NOT EXISTS chandra_kalas (
  id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 16),
  name TEXT NOT NULL UNIQUE,
  image_path TEXT NOT NULL
);

INSERT INTO chandra_kalas (id, name, image_path) VALUES
  (1, 'Amrita', '/resources/1. Amrita.png'),
  (2, 'Manda', '/resources/2. Manda.png'),
  (3, 'Pusha', '/resources/3. Pusha.png'),
  (4, 'Tushti', '/resources/4. Tushti.png'),
  (5, 'Pushti', '/resources/5. Pushti.png'),
  (6, 'Rati', '/resources/6. Rati.png'),
  (7, 'Dhriti', '/resources/7. Dhriti.png'),
  (8, 'Shashini', '/resources/8. Shashini.png'),
  (9, 'Chandrika', '/resources/9. Chandrika.png'),
  (10, 'Kanti', '/resources/10. Kanti.png'),
  (11, 'Jyotsna', '/resources/11. Jyotsna.png'),
  (12, 'Shri', '/resources/12. Shri.png'),
  (13, 'Priti', '/resources/13. Priti.png'),
  (14, 'Angada', '/resources/14. Angada.png'),
  (15, 'Purna', '/resources/15. Purna.png'),
  (16, 'Purnamrita', '/resources/16. Purnamrita.png')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('meditation', 'healing', 'divine')),
  category_label TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  time_label TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  modes JSONB NOT NULL DEFAULT '[]'::jsonb,
  cta_layout TEXT NOT NULL DEFAULT 'dual' CHECK (cta_layout IN ('dual', 'single')),
  capacity INTEGER NOT NULL DEFAULT 0,
  price_label TEXT NOT NULL DEFAULT 'On Request',
  external_url TEXT NOT NULL DEFAULT '',
  register_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  guidance_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_bookings (
  id UUID PRIMARY KEY,
  ref_code TEXT NOT NULL UNIQUE,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  event_title TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'Online',
  seats INTEGER NOT NULL DEFAULT 1 CHECK (seats >= 1),
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_bookings_event_id ON event_bookings(event_id);
CREATE INDEX IF NOT EXISTS idx_event_bookings_status ON event_bookings(status);

CREATE TABLE IF NOT EXISTS consultation_bookings (
  id UUID PRIMARY KEY,
  ref_code TEXT NOT NULL UNIQUE,
  consultation_type TEXT NOT NULL DEFAULT 'Divine Session',
  full_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  preferred_date TEXT NOT NULL DEFAULT '',
  preferred_slot TEXT NOT NULL DEFAULT 'Flexible',
  mode TEXT NOT NULL DEFAULT 'Online',
  concern TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'completed', 'cancelled')),
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consultations_status ON consultation_bookings(status);

CREATE TABLE IF NOT EXISTS enquiries (
  id UUID PRIMARY KEY,
  ref_code TEXT NOT NULL UNIQUE,
  topic TEXT NOT NULL DEFAULT 'General Enquiry',
  full_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'resolved')),
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);

CREATE TABLE IF NOT EXISTS consultation_platform_store (
  store_key TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

