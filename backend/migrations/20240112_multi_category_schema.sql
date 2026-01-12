-- Create pivot table for Image <-> Category (Many-to-Many)
CREATE TABLE IF NOT EXISTS image_categories (
    image_id UUID REFERENCES images(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (image_id, category_id)
);

-- Migrate existing data from images table to image_categories
INSERT INTO image_categories (image_id, category_id, display_order)
SELECT id, category_id, display_order
FROM images
WHERE category_id IS NOT NULL
ON CONFLICT (image_id, category_id) DO NOTHING;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_image_categories_image_id ON image_categories(image_id);
CREATE INDEX IF NOT EXISTS idx_image_categories_category_id ON image_categories(category_id);

-- Enable RLS
ALTER TABLE image_categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow users to view/modify if they own the related image (checking hotel_id via images table)
CREATE POLICY "Users can view image categories for their hotel"
ON image_categories FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM images
        WHERE images.id = image_categories.image_id
        AND images.hotel_id = auth.uid()
    )
);

CREATE POLICY "Users can insert image categories for their hotel"
ON image_categories FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM images
        WHERE images.id = image_categories.image_id
        AND images.hotel_id = auth.uid()
    )
);

CREATE POLICY "Users can delete image categories for their hotel"
ON image_categories FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM images
        WHERE images.id = image_categories.image_id
        AND images.hotel_id = auth.uid()
    )
);

CREATE POLICY "Users can update display_order for their hotel"
ON image_categories FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM images
        WHERE images.id = image_categories.image_id
        AND images.hotel_id = auth.uid()
    )
);
