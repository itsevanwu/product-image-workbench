CREATE TABLE workflow_project (
  id uuid PRIMARY KEY,
  owner_hash char(64) NOT NULL,
  name varchar(100) NOT NULL CHECK (length(trim(name)) > 0),
  source_image bytea NOT NULL,
  base_image bytea,
  source_status text NOT NULL DEFAULT 'uploaded' CHECK (source_status IN ('uploaded','reviewing','repairable','retake','repairing','repaired','ready')),
  source_review jsonb,
  repair_note text,
  source_error text,
  previous_status text,
  requested_note text,
  worker_token uuid,
  lease_until timestamptz(3),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX workflow_project_owner_recent ON workflow_project(owner_hash, updated_at DESC, id);
CREATE TABLE workflow_output (
  project_id uuid NOT NULL REFERENCES workflow_project(id) ON DELETE CASCADE ON UPDATE CASCADE,
  skill_id text NOT NULL,
  skill jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','generating','reviewing','reviewed','generation-error','review-error')),
  image bytea,
  review jsonb,
  error text,
  decision text NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending','approved','rejected')),
  note text,
  decided_at timestamptz(3),
  worker_token uuid,
  lease_until timestamptz(3),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY(project_id, skill_id),
  CHECK (decision <> 'approved' OR (
    status = 'reviewed' AND image IS NOT NULL AND review IS NOT NULL
    AND COALESCE(review->>'verdict','') IN ('pass','manual')
  ))
);

-- Version checks prevent decisions from stale tabs being applied to a new render.
CREATE FUNCTION workflow_output_increment_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.version := OLD.version + 1;
  RETURN NEW;
END;
$$;
CREATE TRIGGER workflow_output_version BEFORE UPDATE ON workflow_output FOR EACH ROW
EXECUTE FUNCTION workflow_output_increment_version();

CREATE TABLE workflow_decision (
  id bigserial PRIMARY KEY,
  project_id uuid NOT NULL,
  skill_id text NOT NULL,
  output_version integer NOT NULL,
  decision text NOT NULL CHECK(decision IN ('approved','rejected')),
  note text,
  review jsonb NOT NULL,
  decided_at timestamptz(3) NOT NULL,
  FOREIGN KEY (project_id,skill_id) REFERENCES workflow_output(project_id,skill_id)
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX workflow_decision_output ON workflow_decision(project_id,skill_id,id);
CREATE FUNCTION workflow_record_decision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO workflow_decision (project_id,skill_id,output_version,decision,note,review,decided_at)
  VALUES (NEW.project_id,NEW.skill_id,OLD.version,NEW.decision,NEW.note,NEW.review,NEW.decided_at);
  RETURN NULL;
END;
$$;
CREATE TRIGGER workflow_output_decision AFTER UPDATE OF decision,decided_at ON workflow_output
FOR EACH ROW WHEN (NEW.decision IN ('approved','rejected'))
EXECUTE FUNCTION workflow_record_decision();
