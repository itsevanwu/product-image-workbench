-- Only unfinished work participates in the recovery scan and capacity checks.
CREATE INDEX workflow_project_pending ON workflow_project(updated_at,id)
  WHERE source_status IN ('reviewing','repairing') AND worker_token IS NULL;
CREATE INDEX workflow_project_lease ON workflow_project(lease_until,id)
  WHERE lease_until IS NOT NULL;
CREATE INDEX workflow_output_pending ON workflow_output(created_at,project_id,skill_id)
  WHERE status='queued';
CREATE INDEX workflow_output_lease ON workflow_output(lease_until,project_id)
  WHERE lease_until IS NOT NULL;
