-- A worker can claim a job long after the submitting browser has left.
ALTER TABLE workflow_project
  ADD COLUMN review_locale text NOT NULL DEFAULT 'zh-CN'
  CHECK (review_locale IN ('zh-CN', 'en'));

ALTER TABLE workflow_output
  ADD COLUMN review_locale text NOT NULL DEFAULT 'zh-CN'
  CHECK (review_locale IN ('zh-CN', 'en'));
