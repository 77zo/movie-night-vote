-- Users table storing account credentials and display names
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(254) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  secret VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  auth_version INT NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Screening rooms with host ownership, current phase, round number, and tie-breaker winner state
CREATE TABLE IF NOT EXISTS rooms (
  code CHAR(8) PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  host INT NOT NULL,
  phase ENUM('nominating','voting','closed') NOT NULL DEFAULT 'nominating',
  round_no INT NOT NULL DEFAULT 1,
  winner_nominee INT NULL,
  tie_broken BOOLEAN NOT NULL DEFAULT FALSE,
  voting_ends_at BIGINT NULL,
  FOREIGN KEY(host) REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Room membership join table
CREATE TABLE IF NOT EXISTS members (
  room CHAR(8) NOT NULL,
  user_id INT NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(room,user_id),
  KEY idx_members_user(user_id),
  FOREIGN KEY(room) REFERENCES rooms(code) ON DELETE CASCADE,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nominated movies per room with cached metadata and nominator attribution
CREATE TABLE IF NOT EXISTS nominees (
  id INT PRIMARY KEY AUTO_INCREMENT,
  room CHAR(8) NOT NULL,
  movie_id VARCHAR(64) NOT NULL,
  title VARCHAR(255) NOT NULL,
  poster VARCHAR(512) NOT NULL,
  release_year VARCHAR(32) NOT NULL DEFAULT '',
  genres VARCHAR(255) NOT NULL DEFAULT '',
  description TEXT,
  nominated_by INT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  KEY idx_active(room,active),
  FOREIGN KEY(room) REFERENCES rooms(code) ON DELETE CASCADE,
  FOREIGN KEY(nominated_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE(room,movie_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Per-round votes enforcing one vote per member per round
CREATE TABLE IF NOT EXISTS votes (
  room CHAR(8) NOT NULL,
  round_no INT NOT NULL,
  voter INT NULL,
  nominee INT NOT NULL,
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  UNIQUE(room,round_no,voter),
  KEY idx_votes(nominee,round_no),
  FOREIGN KEY(room) REFERENCES rooms(code) ON DELETE CASCADE,
  FOREIGN KEY(nominee) REFERENCES nominees(id) ON DELETE CASCADE,
  FOREIGN KEY(voter) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE rooms ADD CONSTRAINT fk_winner FOREIGN KEY IF NOT EXISTS fk_winner(winner_nominee) REFERENCES nominees(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS winners (
  room CHAR(8) NOT NULL,
  round_no INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  total INT NOT NULL,
  PRIMARY KEY(room,round_no),
  FOREIGN KEY(room) REFERENCES rooms(code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
  bucket CHAR(64) PRIMARY KEY,
  attempts INT NOT NULL,
  expires BIGINT NOT NULL,
  KEY expiry(expires)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS catalog_cache (
  digest CHAR(64) PRIMARY KEY,
  payload MEDIUMTEXT NOT NULL,
  expires BIGINT NOT NULL,
  KEY expiry(expires)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS translations (
  digest CHAR(64) PRIMARY KEY,
  description_ar TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS room_blocks (
  room CHAR(8) NOT NULL,
  user_id INT NOT NULL,
  PRIMARY KEY(room,user_id),
  FOREIGN KEY(room) REFERENCES rooms(code) ON DELETE CASCADE,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
