-- Add tags and metadata columns to images table

ALTER TABLE images 
ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}';

-- Create an index on tags for faster filtering (GIN index is best for arrays)
CREATE INDEX IF NOT EXISTS idx_images_tags ON images USING GIN (tags);

-- Comment on columns
COMMENT ON COLUMN images.tags IS 'Array of tags for the image';
COMMENT ON COLUMN images.metadata IS 'JSONB object containing image metadata (width, height, size, etc.)';
