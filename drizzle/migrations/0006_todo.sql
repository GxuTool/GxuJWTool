CREATE TABLE IF NOT EXISTS `todoItems` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`listId` integer,
	`title` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`isCompleted` integer DEFAULT false NOT NULL,
	`isImportant` integer DEFAULT false NOT NULL,
	`myDayDate` text,
	`dueAt` integer,
	`completedAt` integer,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `todoItems_listId_isCompleted_idx` ON `todoItems` (`listId`,`isCompleted`);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `todoLists` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`icon` text DEFAULT 'format-list-bulleted' NOT NULL,
	`color` text,
	`sortOrder` integer DEFAULT 0 NOT NULL,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);
