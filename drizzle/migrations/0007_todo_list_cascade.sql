CREATE TRIGGER IF NOT EXISTS `todoLists_delete_items`
AFTER DELETE ON `todoLists`
FOR EACH ROW
BEGIN
    DELETE FROM `todoItems` WHERE `listId` = OLD.`id`;
END;
