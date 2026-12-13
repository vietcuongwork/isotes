CREATE TABLE `trip_visits` (
	`trip_id` text PRIMARY KEY NOT NULL,
	`last_opened_at` integer NOT NULL,
	FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON UPDATE no action ON DELETE no action
);
