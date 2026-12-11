CREATE TABLE IF NOT EXISTS `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`nickname` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `test_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`nickname` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `checkins` (
	`player_id` text NOT NULL,
	`day` integer NOT NULL,
	`date` text NOT NULL,
	`art` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`player_id`, `day`),
	FOREIGN KEY (`player_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "checkins_day" CHECK("checkins"."day" BETWEEN 1 AND 81)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `test_checkins` (
	`player_id` text NOT NULL,
	`day` integer NOT NULL,
	`date` text NOT NULL,
	`art` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`player_id`, `day`),
	FOREIGN KEY (`player_id`) REFERENCES `test_profiles`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "test_checkins_day" CHECK("test_checkins"."day" BETWEEN 1 AND 81)
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS wood_sessions (
  player_id text NOT NULL,
  mode text NOT NULL,
  hits integer NOT NULL CHECK(hits > 0),
  PRIMARY KEY(player_id, mode)
);
