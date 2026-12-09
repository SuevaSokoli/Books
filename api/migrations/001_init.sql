-- Lexojmë! — skema fillestare.
-- Pupils, books, the books each pupil has read, class-library loans and the class settings.

CREATE TABLE pupils (
  id          text PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 64),
  name        text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  gender      char(1) CHECK (gender IN ('f', 'm')),
  color_index integer NOT NULL DEFAULT 0 CHECK (color_index BETWEEN 0 AND 7),
  created_at  date NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE books (
  id         text PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 64),
  title      text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  -- Title without accents, lower case, single spaces: "Çarli" and "carli" are the same book.
  title_key  text NOT NULL,
  author     text NOT NULL DEFAULT '' CHECK (length(author) <= 120),
  created_at date NOT NULL DEFAULT CURRENT_DATE,
  CONSTRAINT books_title_key_unique UNIQUE (title_key)
);

-- A pupil has read a book at most once (the primary key enforces it).
CREATE TABLE reads (
  pupil_id text NOT NULL REFERENCES pupils (id) ON DELETE CASCADE,
  book_id  text NOT NULL REFERENCES books (id) ON DELETE CASCADE,
  date     date NOT NULL DEFAULT CURRENT_DATE,
  PRIMARY KEY (pupil_id, book_id)
);
CREATE INDEX reads_book_id_idx ON reads (book_id);

-- Class-library books a child has at home right now.
CREATE TABLE loans (
  book_id  text NOT NULL REFERENCES books (id) ON DELETE CASCADE,
  pupil_id text NOT NULL REFERENCES pupils (id) ON DELETE CASCADE,
  date     date NOT NULL DEFAULT CURRENT_DATE,
  PRIMARY KEY (book_id, pupil_id)
);
CREATE INDEX loans_pupil_id_idx ON loans (pupil_id);

-- One row only (id = 1).
CREATE TABLE settings (
  id           integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  class_name   text NOT NULL DEFAULT '3B' CHECK (length(class_name) BETWEEN 1 AND 20),
  goal         integer NOT NULL DEFAULT 150 CHECK (goal BETWEEN 1 AND 100000),
  is_demo      boolean NOT NULL DEFAULT false,
  last_book_id text REFERENCES books (id) ON DELETE SET NULL
);
INSERT INTO settings (id) VALUES (1);
