CREATE TABLE `password_resets` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`artist_id` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`artist_id`) REFERENCES `artists`(`id`) ON UPDATE no action ON DELETE no action
);
