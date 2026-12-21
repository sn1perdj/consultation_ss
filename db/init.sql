CREATE TABLE IF NOT EXISTS chandra_kalas (
  id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 16),
  name TEXT NOT NULL UNIQUE,
  image_path TEXT NOT NULL
);

INSERT INTO chandra_kalas (id, name, image_path) VALUES
  (1, 'Amrita', '/resources/1. Amrita.png'),
  (2, 'Manda', '/resources/2. Manda.png'),
  (3, 'Pusha', '/resources/3. Pusha.png'),
  (4, 'Tushti', '/resources/4. Tushti.png'),
  (5, 'Pushti', '/resources/5. Pushti.png'),
  (6, 'Rati', '/resources/6. Rati.png'),
  (7, 'Dhriti', '/resources/7. Dhriti.png'),
  (8, 'Shashini', '/resources/8. Shashini.png'),
  (9, 'Chandrika', '/resources/9. Chandrika.png'),
  (10, 'Kanti', '/resources/10. Kanti.png'),
  (11, 'Jyotsna', '/resources/11. Jyotsna.png'),
  (12, 'Shri', '/resources/12. Shri.png'),
  (13, 'Priti', '/resources/13. Priti.png'),
  (14, 'Angada', '/resources/14. Angada.png'),
  (15, 'Purna', '/resources/15. Purna.png'),
  (16, 'Purnamrita', '/resources/16. Purnamrita.png')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, image_path = EXCLUDED.image_path;
