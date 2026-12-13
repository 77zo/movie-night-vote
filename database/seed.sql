-- Optional local fixtures only
START TRANSACTION;
INSERT INTO users(email,name,secret) VALUES
('host@example.test','Sara','$2y$12$0XtVVqTxdV6G08fsllQnT.fz68BMFocRSAfwEwj10S7AUXPCHqQT2'),
('guest@example.test','Faisal','$2y$12$0XtVVqTxdV6G08fsllQnT.fz68BMFocRSAfwEwj10S7AUXPCHqQT2'),
('viewer@example.test','Lina','$2y$12$0XtVVqTxdV6G08fsllQnT.fz68BMFocRSAfwEwj10S7AUXPCHqQT2');
SET @host=(SELECT id FROM users WHERE email='host@example.test');
INSERT INTO rooms(code,title,host) VALUES('ACED2026','Friday classics',@host);
INSERT INTO members(room,user_id) SELECT 'ACED2026',id FROM users WHERE email IN ('host@example.test','guest@example.test','viewer@example.test');
INSERT INTO nominees(room,movie_id,title,poster,release_year,genres,nominated_by) VALUES
('ACED2026','tt0816692','Interstellar','/orbit.svg','2014','Sci-Fi, Drama',@host),
('ACED2026','tt0114709','Toy Story','/play.svg','1995','Animation, Family',@host);
COMMIT;
