-- Tạm dừng khi làm bài. Thời gian tạm dừng không tính vào giờ làm bài.
-- allow_pause: gia sư có thể tắt cho bài kiểm tra; bài đã giao từ trước mặc định được tạm dừng.
ALTER TABLE assignments ADD COLUMN allow_pause INTEGER NOT NULL DEFAULT 1 CHECK (allow_pause IN (0, 1));
ALTER TABLE attempts ADD COLUMN paused_at TEXT;                         -- NULL = đang làm; có giá trị = đang tạm dừng từ lúc đó
ALTER TABLE attempts ADD COLUMN paused_ms INTEGER NOT NULL DEFAULT 0;   -- tổng thời gian các lần tạm dừng đã kết thúc
ALTER TABLE attempts ADD COLUMN pause_count INTEGER NOT NULL DEFAULT 0;
