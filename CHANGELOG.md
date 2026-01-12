# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased] - 2024-01-12

### Added
- **UI Enhancements**:
    - **Unified Upload**: Merged category selection toggles directly into the `UploadZone` for a smoother workflow.
    - **Drag & Drop**: Added full drag-and-drop file upload support.
    - **Optimization Badge**: Added "Auto-optimized for Web" indicator to the upload area.
    - **Rich Empty State**: Added a friendly illustration and action button when a category has no images.
- **Tag Improvements**:
    - **Tag List**: Added a dedicated, scrollable tag filter bar immediately below the menu.
    - **Visibility**: Moved tags from covering the image to a clean white bar below each image card.
- **Error Handling**:
    - **Detailed Errors**: Frontend now explicitly renders detailed error messages from backend (e.g., "File too large") instead of generic failures.
    - **Visibility**: Error messages are displayed inline with text wrapping for better readability.

### Changed
- **Menu Design**: Redesigned the Category Filter Bar into a segmented control style with integrated thumbnails.
- **Grid Layout**: Tweaked grid responsiveness and spacing. Verified square aspect ratio for consistency.
- **Upload Feedback**: Improved the upload progress and status indicators.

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
