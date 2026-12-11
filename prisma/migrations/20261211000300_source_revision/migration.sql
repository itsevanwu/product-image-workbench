-- A reshoot replaces the source for this project. Its asset URLs must change
-- even if an existing browser is still showing a preview of the previous item.
ALTER TABLE workflow_project ADD COLUMN source_revision integer NOT NULL DEFAULT 1;
