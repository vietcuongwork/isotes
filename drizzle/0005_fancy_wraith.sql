CREATE TABLE `exchange_rates` (
	`paid_currency_code` text NOT NULL,
	`trip_currency_code` text NOT NULL,
	`date` text NOT NULL,
	`rate` real NOT NULL,
	`fetched_at` integer NOT NULL,
	PRIMARY KEY(`paid_currency_code`, `trip_currency_code`, `date`)
);
