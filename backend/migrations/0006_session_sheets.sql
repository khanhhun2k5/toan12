-- Mỗi buổi học có nhiều phiếu, không còn chia phiếu học tập / phiếu bài tập.
-- Hai cột cũ sessions.class_exam_id, homework_exam_id được chép sang đây rồi không dùng nữa
-- (SQLite không xoá được cột có khoá ngoại nên giữ nguyên).
CREATE TABLE session_sheets (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  exam_id    TEXT NOT NULL REFERENCES exams(id),
  added_at   TEXT NOT NULL,
  PRIMARY KEY (session_id, exam_id)
);
CREATE INDEX idx_session_sheets_exam ON session_sheets(exam_id);
INSERT INTO session_sheets (session_id, exam_id, added_at)
  SELECT id, class_exam_id, created_at FROM sessions WHERE class_exam_id IS NOT NULL;
INSERT OR IGNORE INTO session_sheets (session_id, exam_id, added_at)
  SELECT id, homework_exam_id, created_at FROM sessions WHERE homework_exam_id IS NOT NULL;
