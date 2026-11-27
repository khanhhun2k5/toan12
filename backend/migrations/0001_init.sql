-- Schema D1 (SQLite). Thời gian lưu ISO-8601 UTC (TEXT). Ngày học lưu YYYY-MM-DD theo giờ VN.
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  role          TEXT NOT NULL CHECK (role IN ('tutor', 'parent', 'student')),
  username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name  TEXT NOT NULL,
  password_hash TEXT NOT NULL,          -- pbkdf2$<iter>$<salt b64>$<hash b64>
  active        INTEGER NOT NULL DEFAULT 1,
  phone         TEXT,
  school        TEXT,
  note          TEXT,
  token_version INTEGER NOT NULL DEFAULT 0, -- tăng lên để thu hồi mọi phiên đăng nhập
  created_at    TEXT NOT NULL
);
CREATE INDEX idx_users_role ON users(role);

CREATE TABLE parent_student (
  parent_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_id, student_id)
);
CREATE INDEX idx_ps_student ON parent_student(student_id);

CREATE TABLE login_attempts (
  username     TEXT PRIMARY KEY COLLATE NOCASE,
  fails        INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT
);

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT INTO settings (key, value) VALUES ('fee_per_session', '200000');

-- ---------- Ngân hàng câu hỏi ----------
CREATE TABLE questions (
  -- seq là bí danh của rowid, cố định qua VACUUM / xuất-nhập: chỉ mục FTS trỏ vào cột này.
  seq        INTEGER PRIMARY KEY,
  id         TEXT NOT NULL UNIQUE,
  type       TEXT NOT NULL CHECK (type IN ('mcq', 'tf', 'short')),
  content    TEXT NOT NULL,
  options    TEXT NOT NULL DEFAULT '[]',   -- JSON string[]
  answer     TEXT NOT NULL,                -- JSON AnswerKey
  solution   TEXT NOT NULL DEFAULT '',
  figures    TEXT NOT NULL DEFAULT '{}',   -- JSON FigureMap (SVG đã render)
  topic      TEXT NOT NULL DEFAULT '',
  level      INTEGER NOT NULL DEFAULT 2 CHECK (level BETWEEN 1 AND 4),
  tags       TEXT NOT NULL DEFAULT '',     -- các thẻ cách nhau bởi dấu phẩy
  plain      TEXT NOT NULL DEFAULT '',     -- văn bản đã bỏ dấu (searchNormalize) của nội dung + phương án + lời giải + chủ đề + thẻ
  deleted    INTEGER NOT NULL DEFAULT 0,   -- xoá mềm: câu đã dùng trong đề vẫn giữ lịch sử
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_q_list ON questions(deleted, updated_at DESC);
CREATE INDEX idx_q_topic ON questions(topic);

-- Tìm kiếm toàn văn. Cột plain đã được chuẩn hoá ở ứng dụng (bỏ dấu, đ->d, chữ thường)
-- nên "ham so", "Hàm Số", "dao ham" đều khớp.
CREATE VIRTUAL TABLE questions_fts USING fts5(
  plain,
  content = 'questions',
  content_rowid = 'seq',
  tokenize = 'unicode61 remove_diacritics 2'
);
CREATE TRIGGER questions_ai AFTER INSERT ON questions BEGIN
  INSERT INTO questions_fts(rowid, plain) VALUES (new.rowid, new.plain);
END;
CREATE TRIGGER questions_ad AFTER DELETE ON questions BEGIN
  INSERT INTO questions_fts(questions_fts, rowid, plain) VALUES ('delete', old.rowid, old.plain);
END;
CREATE TRIGGER questions_au AFTER UPDATE OF plain ON questions BEGIN
  INSERT INTO questions_fts(questions_fts, rowid, plain) VALUES ('delete', old.rowid, old.plain);
  INSERT INTO questions_fts(rowid, plain) VALUES (new.rowid, new.plain);
END;

-- ---------- Đề ----------
CREATE TABLE exams (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  duration_min INTEGER,
  deleted      INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX idx_exams_list ON exams(deleted, updated_at DESC);

CREATE TABLE exam_questions (
  exam_id     TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  question_id TEXT NOT NULL REFERENCES questions(id),
  points      REAL NOT NULL,
  PRIMARY KEY (exam_id, position)
);
CREATE INDEX idx_eq_question ON exam_questions(question_id);

-- ---------- Giao bài & làm bài ----------
CREATE TABLE assignments (
  id          TEXT PRIMARY KEY,
  exam_id     TEXT NOT NULL REFERENCES exams(id),
  student_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('homework', 'classwork')),
  assigned_at TEXT NOT NULL,
  due_at      TEXT,
  note        TEXT,
  deleted     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_asg_student ON assignments(student_id, deleted, assigned_at DESC);
CREATE INDEX idx_asg_exam ON assignments(exam_id);

-- Mỗi bài giao có tối đa 1 lượt làm. Đề được "đóng băng" vào snapshot lúc bắt đầu
-- để sửa câu hỏi sau này không làm đổi điểm bài đã nộp.
CREATE TABLE attempts (
  id            TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL UNIQUE REFERENCES assignments(id) ON DELETE CASCADE,
  student_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id       TEXT NOT NULL REFERENCES exams(id),
  snapshot      TEXT NOT NULL,   -- JSON: [{questionId, points, type, content, options, figures, answer, solution, topic}]
  answers       TEXT NOT NULL DEFAULT '{}',  -- JSON Record<questionId, StudentAnswer>
  started_at    TEXT NOT NULL,
  submitted_at  TEXT,
  duration_sec  INTEGER,
  score         REAL,
  max_score     REAL,
  score10       REAL,
  results       TEXT              -- JSON QuestionResult[]
);
CREATE INDEX idx_att_student ON attempts(student_id, submitted_at);

-- ---------- Buổi học & lương ----------
CREATE TABLE sessions (
  id           TEXT PRIMARY KEY,
  student_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date         TEXT NOT NULL,       -- YYYY-MM-DD giờ VN
  start_time   TEXT,
  duration_min INTEGER NOT NULL DEFAULT 90,
  topic        TEXT NOT NULL DEFAULT '',
  content      TEXT NOT NULL DEFAULT '',
  tutor_note   TEXT NOT NULL DEFAULT '',
  rating       INTEGER CHECK (rating BETWEEN 1 AND 5),
  status       TEXT NOT NULL DEFAULT 'done' CHECK (status IN ('done', 'cancelled')),
  fee          INTEGER NOT NULL,     -- học phí buổi này, chốt lúc tạo
  created_at   TEXT NOT NULL
);
CREATE INDEX idx_sessions_month ON sessions(date, student_id);
CREATE INDEX idx_sessions_student ON sessions(student_id, date DESC);

CREATE TABLE payments (
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month      TEXT NOT NULL,      -- YYYY-MM
  amount     INTEGER NOT NULL,
  paid_at    TEXT NOT NULL,
  PRIMARY KEY (student_id, month)
);

-- ---------- Khích lệ ----------
CREATE TABLE praises (
  id         TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message    TEXT NOT NULL,
  sticker    TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_praises_student ON praises(student_id, created_at DESC);
