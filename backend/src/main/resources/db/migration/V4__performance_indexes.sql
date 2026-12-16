-- Feed ordering (status, featured first, then published date/id).
DROP INDEX ix_ideas_feed;
CREATE INDEX ix_ideas_feed ON ideas (status, is_featured DESC, published_at DESC, id DESC);

-- Admin moderation queues ordered by created/updated date.
CREATE INDEX ix_ideas_admin_updated ON ideas (updated_at DESC, id DESC);
CREATE INDEX ix_ideas_admin_status_updated ON ideas (status, updated_at DESC, id DESC);
CREATE INDEX ix_ideas_admin_pending ON ideas (status, created_at ASC, id ASC);

-- Admin comment timeline.
CREATE INDEX ix_comments_admin_created ON comments (created_at DESC, id DESC);

-- Vote counts: include id so count(v.id) can be answered from an index-only scan.
DROP INDEX ix_votes_idea;
CREATE INDEX ix_votes_idea ON votes (idea_id) INCLUDE (id);

-- Substring search on idea title/description (measured > 50 ms at 10k ideas).
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX ix_ideas_title_trgm ON ideas USING gin (title gin_trgm_ops);
CREATE INDEX ix_ideas_description_trgm ON ideas USING gin (description gin_trgm_ops);
