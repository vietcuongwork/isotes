ALTER TABLE `expense_splits` ADD `paid_individual_amount` real;--> statement-breakpoint
ALTER TABLE `expenses` ADD `paid_currency_code` text;--> statement-breakpoint
ALTER TABLE `expenses` ADD `paid_amount` real;--> statement-breakpoint
ALTER TABLE `expenses` ADD `rate` real;