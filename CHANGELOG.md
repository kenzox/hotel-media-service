# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased] - 2024-01-10

### Added
- **Tag System**: Implemented full support for tagging images.
  - Added `tags` column to database.
  - Added "Add Tag" UI in Media Gallery bulk actions.
  - Added `TagManager` component for listing tag statistics, filtering by tag, and global tag deletion.
- **Image Metadata**: Automatically extracting and saving image metadata (width, height, format, size) to the database on upload.
- **Multi-Category Selection**: Updated `FilterBar` and filtering logic to support selecting multiple categories simultaneously (OR logic).
- **Category Thumbnails**: Added visual indicators for category thumbnails in the filter bar.
- **Developer Preview**: Added a section in the gallery to inspect raw image data including new metadata.

### Changed
- **Codebase Localization**: Translated all backend comments, error messages, and logs from Turkish to English for better international maintainability.
- **Reorder Logic**: fixed a critical bug where reordering a filtered list caused state inconsistencies (missing images). Reordering is now safer and persists correctly.
- **Upload Logic**: `display_order` is now automatically calculated as `max_order + 1` for new uploads to ensure they appear at the end of the list.
- **Filter Bar**: Updated UI to show active states for multiple selected categories.

### Fixed
- **Reorder Bug**: Fixed issue where `reorderImages` was using `upsert` which caused validation errors. Switched to sequential updates.
- **State Management**: Fixed `useMediaLibrary` state merge logic during reordering to prevent data loss in the frontend view.

### Database
- Added migration `20240110_add_tags_meta.sql` for `tags` and `metadata` columns.
