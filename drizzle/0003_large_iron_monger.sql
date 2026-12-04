CREATE TABLE `expense_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`expense_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`snapshot` text NOT NULL,
	FOREIGN KEY (`expense_id`) REFERENCES `expenses`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `expense_revisions_expense_id_idx` ON `expense_revisions` (`expense_id`);