ALTER TABLE assignments ADD COLUMN oral_review INTEGER NOT NULL DEFAULT 0 CHECK (oral_review IN (0, 1));
ALTER TABLE attempts ADD COLUMN review_index INTEGER;
ALTER TABLE attempts ADD COLUMN review_outcome TEXT CHECK (review_outcome IN ('independent', 'prompted', 'revisit'));
