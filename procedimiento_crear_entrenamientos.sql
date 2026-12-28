USE planificador;

DROP PROCEDURE IF EXISTS sp_crear_entrenamiento;
DROP PROCEDURE IF EXISTS sp_interno_crear_entrenamiento;

DELIMITER $$

-- Uso interno: no dar permiso de ejecución a la cuenta de la aplicación
CREATE PROCEDURE sp_interno_crear_entrenamiento(
    IN  p_usuario          VARCHAR(32),
    IN  p_disciplina       TEXT,
    IN  p_fecha_programada TEXT,         -- 'AAAA-MM-DD'
    IN  p_titulo           TEXT,
    IN  p_notas            LONGTEXT,
    IN  p_bloques          LONGTEXT,     -- JSON
    IN  p_es_plantilla     BOOLEAN,
    OUT p_entrenamiento_id INT
)
BEGIN
    DECLARE v_disciplina_id INT;
    DECLARE v_fecha         DATE;
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    -- Ante cualquier error se deshace todo
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        SET p_entrenamiento_id = NULL;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_usuario) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El usuario no existe';
    END IF;

    SET v_disciplina_id = (SELECT id FROM disciplinas WHERE nombre = TRIM(p_disciplina));

    IF v_disciplina_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La disciplina no existe';
    END IF;

    IF NOT p_es_plantilla THEN
        SET v_fecha = p_fecha_programada;

        IF v_fecha IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La fecha programada es obligatoria';
        END IF;
    END IF;

    START TRANSACTION;

    INSERT INTO entrenamientos (creado_por, disciplina_id, es_plantilla,
                                fecha_programada, titulo, notas)
    VALUES (p_usuario, v_disciplina_id, p_es_plantilla, v_fecha,
            NULLIF(TRIM(p_titulo), ''), NULLIF(TRIM(p_notas), ''));

    SET p_entrenamiento_id = LAST_INSERT_ID();

    CALL sp_interno_guardar_bloques(p_entrenamiento_id, p_bloques);
    CALL sp_interno_validar_disciplina(p_entrenamiento_id);

    COMMIT;
END$$

CREATE PROCEDURE sp_crear_entrenamiento(
    IN  p_usuario          VARCHAR(32),  -- el usuario con sesión iniciada
    IN  p_disciplina       TEXT,
    IN  p_fecha_programada TEXT,         -- 'AAAA-MM-DD'
    IN  p_titulo           TEXT,
    IN  p_notas            LONGTEXT,
    IN  p_bloques          LONGTEXT,     -- JSON
    OUT p_entrenamiento_id INT
)
BEGIN
    CALL sp_interno_crear_entrenamiento(p_usuario, p_disciplina, p_fecha_programada,
        p_titulo, p_notas, p_bloques, FALSE, p_entrenamiento_id);
END$$

DELIMITER ;
