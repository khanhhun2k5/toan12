-- v2: dạng bài, phiếu buổi học, chống dò mật khẩu theo IP, trần lượt gọi AI.

-- Dạng bài: cấp dưới của chủ đề (vd: Chủ đề "Mặt cầu" → dạng "Viết phương trình mặt cầu biết tâm và bán kính").
ALTER TABLE questions ADD COLUMN subtopic TEXT NOT NULL DEFAULT '';
CREATE INDEX idx_q_topic_sub ON questions(topic, subtopic);

-- Phiếu học tập (làm trên lớp) và phiếu bài tập (về nhà) của buổi học: đều là một đề trong bảng exams.
ALTER TABLE sessions ADD COLUMN class_exam_id TEXT REFERENCES exams(id);
ALTER TABLE sessions ADD COLUMN homework_exam_id TEXT REFERENCES exams(id);

-- Đếm lần đăng nhập sai theo IP trong cửa sổ 15 phút (trên mọi tài khoản).
-- Bảng login_attempts giờ dùng khoá "username|ip" nên gõ sai từ máy lạ không khoá được máy của chủ tài khoản.
CREATE TABLE login_ip_attempts (
  ip           TEXT PRIMARY KEY,
  fails        INTEGER NOT NULL DEFAULT 0,
  window_start TEXT NOT NULL
);
DELETE FROM login_attempts;

-- Số lần gọi AI mỗi ngày (giờ VN) để không đốt hết hạn mức Gemini.
CREATE TABLE ai_usage (
  day   TEXT PRIMARY KEY,
  calls INTEGER NOT NULL DEFAULT 0
);
