-- Run once via MariaDB CLI from project root after backing up. Stop writes first.
RENAME TABLE users TO old_users, rooms TO old_rooms, nominees TO old_nominees, members TO old_members, votes TO old_votes;
SOURCE database/schema.sql
START TRANSACTION;
INSERT INTO users(id,email,name,secret,created_at) SELECT id,email,name,secret,NULL FROM old_users;
INSERT INTO rooms(code,title,host,phase,round_no,tie_broken,created_at)
 SELECT code,title,host,phase,round_no,tie_broken,created_at FROM old_rooms;
INSERT INTO members(room,user_id) SELECT room,user_id FROM old_members;
INSERT INTO nominees SELECT id,room,movie_id,title,poster,release_year,genres,description,nominated_by,COALESCE(active,1) FROM old_nominees;
INSERT INTO votes(room,round_no,voter,nominee) SELECT * FROM old_votes;
-- Recompute old closed ballots. Only preserve a drawn winner if it was a leader.
CREATE TEMPORARY TABLE tallies AS
 SELECT r.code,n.id,COUNT(v.voter) AS total FROM rooms r JOIN nominees n ON n.room=r.code
 JOIN votes v ON v.nominee=n.id AND v.round_no=r.round_no
 WHERE r.phase='closed' AND n.active=1 GROUP BY r.code,n.id;
CREATE TEMPORARY TABLE maxima AS SELECT code,MAX(total) AS best FROM tallies GROUP BY code;
UPDATE rooms r JOIN (
 SELECT t.code,COUNT(*) AS leaders,MIN(t.id) AS first_id,MAX(IF(o.winner_nominee=t.id,t.id,NULL)) AS draw_id
 FROM tallies t JOIN maxima x ON x.code=t.code AND t.total=x.best JOIN old_rooms o ON BINARY o.code=BINARY t.code GROUP BY t.code
) a ON r.code=a.code SET r.winner_nominee=IF(a.leaders=1,a.first_id,a.draw_id),r.tie_broken=(a.leaders>1 AND a.draw_id IS NOT NULL);
INSERT INTO winners SELECT r.code,r.round_no,n.title,COUNT(v.voter) FROM rooms r
 JOIN nominees n ON n.id=r.winner_nominee LEFT JOIN votes v ON v.nominee=n.id AND v.round_no=r.round_no
 WHERE r.phase='closed' GROUP BY r.code,r.round_no,n.title;
COMMIT;
