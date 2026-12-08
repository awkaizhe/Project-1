-- Run once after 003-pdf-table-names.sql.
-- Aligns OutfitItems with the ClothingItems terminology used by the final API.
USE perstyle_ai;

SET @has_legacy_column := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = 'perstyle_ai'
    AND table_name = 'outfit_items'
    AND column_name = 'wardrobe_item_id'
);
SET @rename_outfit_item_column := IF(
  @has_legacy_column > 0,
  'ALTER TABLE outfit_items RENAME COLUMN wardrobe_item_id TO clothing_item_id',
  'SELECT 1'
);
PREPARE statement FROM @rename_outfit_item_column;
EXECUTE statement;
DEALLOCATE PREPARE statement;
