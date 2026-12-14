-- 1. Core Users Table
CREATE TABLE "users" (
  "id" serial PRIMARY KEY,
  "email" varchar(255) UNIQUE NOT NULL,
  "username" varchar(50) UNIQUE NOT NULL,
  "password_hash" varchar(255),
  "display_name" varchar(50) NOT NULL,
  "bio" varchar(160),
  "profile_image_url" varchar(255),
  "is_verified" boolean DEFAULT FALSE,
  "created_at" timestamp DEFAULT (CURRENT_TIMESTAMP)
);

-- 2. Posts Table (Includes Phase 2 Privacy Flag)
CREATE TABLE "posts" (
  "id" serial PRIMARY KEY,
  "user_id" int NOT NULL,
  "content" varchar(280) NOT NULL,
  "image_url" varchar(255),
  "is_follower_only" boolean DEFAULT FALSE,
  "created_at" timestamp DEFAULT (CURRENT_TIMESTAMP)
);

-- 3. Social Graph (Follows)
CREATE TABLE "follows" (
  "follower_id" int NOT NULL,
  "following_id" int NOT NULL,
  "created_at" timestamp DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY ("follower_id", "following_id")
);

-- 4. Post Engagements (Likes)
CREATE TABLE "likes" (
  "user_id" int NOT NULL,
  "post_id" int NOT NULL,
  "created_at" timestamp DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY ("user_id", "post_id")
);

-- 5. Comments
CREATE TABLE "comments" (
  "id" serial PRIMARY KEY,
  "post_id" int NOT NULL,
  "user_id" int NOT NULL,
  "content" varchar(280) NOT NULL,
  "created_at" timestamp DEFAULT (CURRENT_TIMESTAMP)
);

-- 6. OTP Verifications (Holds pending user payload during registration)
CREATE TABLE "otp_verifications" (
  "id" serial PRIMARY KEY,
  "email" varchar(255) UNIQUE NOT NULL,
  "username" varchar(50),
  "display_name" varchar(100),
  "password_hash" varchar(255),
  "otp_code" varchar(6) NOT NULL,
  "created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
  "expires_at" timestamp NOT NULL
);

-- 7. Password Resets (Holds temporary codes for forgotten passwords)
CREATE TABLE "password_resets" (
  "id" serial PRIMARY KEY,
  "email" varchar(255) UNIQUE NOT NULL,
  "otp_code" varchar(6) NOT NULL,
  "created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
  "expires_at" timestamp NOT NULL
);

-- 8. Foreign Key Constraints (with Cascading Deletes)
ALTER TABLE "posts" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE;
ALTER TABLE "follows" ADD FOREIGN KEY ("follower_id") REFERENCES "users" ("id") ON DELETE CASCADE;
ALTER TABLE "follows" ADD FOREIGN KEY ("following_id") REFERENCES "users" ("id") ON DELETE CASCADE;
ALTER TABLE "likes" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE;
ALTER TABLE "likes" ADD FOREIGN KEY ("post_id") REFERENCES "posts" ("id") ON DELETE CASCADE;
ALTER TABLE "comments" ADD FOREIGN KEY ("post_id") REFERENCES "posts" ("id") ON DELETE CASCADE;
ALTER TABLE "comments" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE;