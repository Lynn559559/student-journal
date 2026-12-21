CREATE TABLE note_file_locations (
 user_id TEXT NOT NULL,
 course_id TEXT NOT NULL,
 file_id TEXT NOT NULL,
 category_id TEXT NOT NULL,
 PRIMARY KEY (user_id, course_id, file_id)
);
