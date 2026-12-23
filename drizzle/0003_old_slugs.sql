CREATE TABLE `old_slugs` (
	`slug` text PRIMARY KEY NOT NULL,
	`artist_id` integer NOT NULL,
	FOREIGN KEY (`artist_id`) REFERENCES `artists`(`id`) ON UPDATE no action ON DELETE no action
);
