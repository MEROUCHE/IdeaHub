ALTER TABLE ideas DROP CONSTRAINT ideas_category_check;

UPDATE ideas SET category = 'OTHER' WHERE category = 'IMPROVEMENT';

ALTER TABLE ideas ADD CONSTRAINT ideas_category_check
  CHECK (category IN ('PROJECT', 'EVENT', 'EDUCATION', 'COMMUNITY', 'OTHER'));
