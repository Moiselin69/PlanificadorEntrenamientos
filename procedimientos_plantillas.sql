USE planificador;

DROP PROCEDURE IF EXISTS sp_crear_plantilla;
DROP PROCEDURE IF EXISTS sp_ver_mis_plantillas;
DROP PROCEDURE IF EXISTS sp_crear_desde_plantilla;

DELIMITER $$

CREATE PROCEDURE sp_crear_plantilla(
    IN  p_usuario      VARCHAR(32),  -- el usuario con sesión iniciada
    IN  p_disciplina   TEXT,
    IN  p_titulo       TEXT,
    IN  p_notas        LONGTEXT,
    IN  p_bloques      LONGTEXT,     -- JSON
    OUT p_plantilla_id INT
)
BEGIN
    IF p_titulo IS NULL OR TRIM(p_titulo) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La plantilla necesita un título';
    END IF;

    CALL sp_interno_crear_entrenamiento(p_usuario, p_disciplina, NULL,
        p_titulo, p_notas, p_bloques, TRUE, p_plantilla_id);
END$$

CREATE PROCEDURE sp_ver_mis_plantillas(
    IN p_usuario VARCHAR(32)
)
BEGIN
    SELECT e.id, d.nombre AS disciplina, e.titulo, e.notas, e.creado_en
    FROM entrenamientos e
    JOIN disciplinas d ON d.id = e.disciplina_id
    WHERE e.creado_por = p_usuario
      AND e.es_plantilla
    ORDER BY d.nombre, e.titulo;
END$$

CREATE PROCEDURE sp_crear_desde_plantilla(
    IN  p_usuario          VARCHAR(32),  -- el usuario con sesión iniciada
    IN  p_plantilla_id     INT,
    IN  p_fecha_programada TEXT,         -- 'AAAA-MM-DD'
    IN  p_titulo           TEXT,         -- NULL = el de la plantilla
    IN  p_notas            LONGTEXT,     -- NULL = las de la plantilla
    IN  p_bloques          LONGTEXT,     -- JSON; NULL = copia exacta
    OUT p_entrenamiento_id INT
)
BEGIN
    DECLARE v_encontrada INT;
    DECLARE v_disciplina VARCHAR(50);
    DECLARE v_titulo     TEXT;
    DECLARE v_notas      LONGTEXT;
    DECLARE v_fecha      DATE;
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        SET p_entrenamiento_id = NULL;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    SELECT MAX(e.id), MAX(d.nombre), MAX(e.titulo), MAX(e.notas)
    INTO v_encontrada, v_disciplina, v_titulo, v_notas
    FROM entrenamientos e
    JOIN disciplinas d ON d.id = e.disciplina_id
    WHERE e.id = p_plantilla_id AND e.creado_por = p_usuario AND e.es_plantilla;

    IF v_encontrada IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La plantilla no existe o no es tuya';
    END IF;

    SET v_fecha = p_fecha_programada;

    IF v_fecha IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La fecha programada es obligatoria';
    END IF;

    SET v_titulo = IFNULL(p_titulo, v_titulo);
    SET v_notas  = IFNULL(p_notas, v_notas);

    IF p_bloques IS NOT NULL THEN
        -- Versión modificada: se valida igual que un entrenamiento nuevo
        CALL sp_interno_crear_entrenamiento(p_usuario, v_disciplina, p_fecha_programada,
            v_titulo, v_notas, p_bloques, FALSE, p_entrenamiento_id);
    ELSE
        START TRANSACTION;

        INSERT INTO entrenamientos (creado_por, disciplina_id, fecha_programada, titulo, notas)
        SELECT p_usuario, disciplina_id, v_fecha,
               NULLIF(TRIM(v_titulo), ''), NULLIF(TRIM(v_notas), '')
        FROM entrenamientos
        WHERE id = p_plantilla_id;

        SET p_entrenamiento_id = LAST_INSERT_ID();

        INSERT INTO bloques (entrenamiento_id, orden, nombre, vueltas)
        SELECT p_entrenamiento_id, orden, nombre, vueltas
        FROM bloques
        WHERE entrenamiento_id = p_plantilla_id;

        INSERT INTO series (entrenamiento_id, bloque_orden, orden, ejercicio_id, cantidad_series,
                            tipo_trabajo, valor_trabajo, peso_kg, tipo_descanso, valor_descanso, notas)
        SELECT p_entrenamiento_id, bloque_orden, orden, ejercicio_id, cantidad_series,
               tipo_trabajo, valor_trabajo, peso_kg, tipo_descanso, valor_descanso, notas
        FROM series
        WHERE entrenamiento_id = p_plantilla_id;

        COMMIT;
    END IF;
END$$

DELIMITER ;
