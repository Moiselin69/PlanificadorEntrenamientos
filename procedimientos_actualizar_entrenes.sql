USE planificador;

DROP PROCEDURE IF EXISTS sp_eliminar_entrenamiento;
DROP PROCEDURE IF EXISTS sp_editar_entrenamiento;

DELIMITER $$

-- Sirve también para las plantillas
CREATE PROCEDURE sp_eliminar_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- quien lo pide (sesión iniciada)
    IN p_entrenamiento_id INT
)
BEGIN
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    START TRANSACTION;

    CALL sp_interno_validar_modificable(p_usuario, p_entrenamiento_id);

    -- Bloques, series y asignaciones se borran en cascada
    DELETE FROM entrenamientos WHERE id = p_entrenamiento_id;

    COMMIT;
END$$

-- En los campos de entrada, NULL significa "no cambiar". Sirve también para las plantillas
CREATE PROCEDURE sp_editar_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- quien lo pide (sesión iniciada)
    IN p_entrenamiento_id INT,
    IN p_disciplina       TEXT,
    IN p_fecha_programada TEXT,         -- 'AAAA-MM-DD'
    IN p_titulo           TEXT,         -- '' borra el título (no en plantillas)
    IN p_notas            LONGTEXT,     -- '' borra las notas
    IN p_bloques          LONGTEXT      -- JSON; si se envía, sustituye TODOS los bloques
)
BEGIN
    DECLARE v_disciplina_id INT;
    DECLARE v_fecha         DATE;
    DECLARE v_es_plantilla  BOOLEAN;
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    SET v_fecha = p_fecha_programada;

    START TRANSACTION;

    CALL sp_interno_validar_modificable(p_usuario, p_entrenamiento_id);

    SELECT disciplina_id, es_plantilla INTO v_disciplina_id, v_es_plantilla
    FROM entrenamientos
    WHERE id = p_entrenamiento_id;

    IF v_es_plantilla AND v_fecha IS NOT NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Una plantilla no puede tener fecha';
    END IF;

    IF v_es_plantilla AND TRIM(p_titulo) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La plantilla necesita un título';
    END IF;

    -- Mover al pasado algo asignado sería inventar historial ajeno
    IF v_fecha < CURDATE() AND (
        EXISTS (SELECT 1 FROM entrenamiento_usuarios WHERE entrenamiento_id = p_entrenamiento_id)
        OR EXISTS (SELECT 1 FROM entrenamiento_grupos WHERE entrenamiento_id = p_entrenamiento_id)
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Un entrenamiento asignado no se puede mover a una fecha pasada';
    END IF;

    IF p_disciplina IS NOT NULL THEN
        SET v_disciplina_id = (SELECT id FROM disciplinas WHERE nombre = TRIM(p_disciplina));

        IF v_disciplina_id IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La disciplina no existe';
        END IF;
    END IF;

    UPDATE entrenamientos SET
        disciplina_id    = v_disciplina_id,
        fecha_programada = IFNULL(v_fecha, fecha_programada),
        titulo = IF(p_titulo IS NULL, titulo, NULLIF(TRIM(p_titulo), '')),
        notas  = IF(p_notas IS NULL, notas, NULLIF(TRIM(p_notas), ''))
    WHERE id = p_entrenamiento_id;

    IF p_bloques IS NOT NULL THEN
        CALL sp_interno_guardar_bloques(p_entrenamiento_id, p_bloques);
    END IF;

    -- También si solo se ha cambiado la disciplina
    CALL sp_interno_validar_disciplina(p_entrenamiento_id);

    COMMIT;
END$$

DELIMITER ;
