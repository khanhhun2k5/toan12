-- Giám sát làm bài: mỗi lần học sinh rời trang (ẩn tab, chuyển cửa sổ), thoát toàn màn hình
-- hoặc cố sao chép đề được ghi lại để gia sư xem. client_id do trình duyệt sinh để gửi lại không tạo trùng.
CREATE TABLE attempt_events (
  id         INTEGER PRIMARY KEY,
  attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  client_id  TEXT NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('hidden', 'blur', 'fullscreen_exit', 'copy')),
  at         TEXT NOT NULL,      -- thời điểm xảy ra (ISO UTC, đã kẹp trong khoảng làm bài)
  away_ms    INTEGER,            -- thời gian rời trang; NULL = chưa quay lại / không áp dụng
  UNIQUE (attempt_id, client_id)
);
CREATE INDEX idx_attempt_events ON attempt_events(attempt_id, at);
