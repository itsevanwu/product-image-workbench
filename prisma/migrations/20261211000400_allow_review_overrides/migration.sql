-- Human approval can override any completed model verdict. Keep the original
-- review so a later reader can see both decisions in the audit history.
ALTER TABLE workflow_output
  DROP CONSTRAINT workflow_output_check,
  ADD CONSTRAINT workflow_output_approval_requires_review CHECK (
    decision <> 'approved' OR (
      status = 'reviewed' AND image IS NOT NULL AND review IS NOT NULL
      AND COALESCE(review->>'verdict','') IN ('pass','manual','reject')
    )
  );
