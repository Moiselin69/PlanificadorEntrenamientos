USE planificador;

DROP PROCEDURE IF EXISTS sp_eliminar_entrenamiento;
DROP PROCEDURE IF EXISTS sp_editar_entrenamiento;

DELIMITER $$

CREATE PROCEDURE sp_eliminar_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- quien lo pide (sesión iniciada)
    IN p_entrenamiento_id INT
)
BEGIN
    -- Bloques, series y asignaciones se borran en cascada
    DELETE FROM entrenamientos
    WHERE id = p_entrenamiento_id AND creado_por = p_usuario;

    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El entrenamiento no existe o no es tuyo';
    END IF;
END$$

-- En los campos de entrada, NULL significa "no cambiar"
CREATE PROCEDURE sp_editar_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- quien lo pide (sesión iniciada)
    IN p_entrenamiento_id INT,
    IN p_disciplina       VARCHAR(50),
    IN p_fecha_programada DATE,
    IN p_titulo           VARCHAR(150), -- '' borra el título
    IN p_notas            TEXT,         -- '' borra las notas
    IN p_bloques          JSON          -- si se envía, sustituye TODOS los bloques
)
BEGIN
    DECLARE v_encontrado    INT;
    DECLARE v_disciplina_id INT;
    DECLARE v_distancia     BOOLEAN;
    DECLARE v_repeticiones  BOOLEAN;
    DECLARE v_ejercicio     BOOLEAN;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    -- Solo el creador; la fila queda bloqueada mientras se edita
    SELECT MAX(id), MAX(disciplina_id) INTO v_encontrado, v_disciplina_id
    FROM entrenamientos
    WHERE id = p_entrenamiento_id AND creado_por = p_usuario
    FOR UPDATE;

    IF v_encontrado IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El entrenamiento no existe o no es tuyo';
    END IF;

    IF p_disciplina IS NOT NULL THEN
        SET v_disciplina_id = (SELECT id FROM disciplinas WHERE nombre = TRIM(p_disciplina));

        IF v_disciplina_id IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La disciplina no existe';
        END IF;
    END IF;

    SELECT permite_distancia, permite_repeticiones, requiere_ejercicio
    INTO v_distancia, v_repeticiones, v_ejercicio
    FROM disciplinas
    WHERE id = v_disciplina_id;

    UPDATE entrenamientos SET
        disciplina_id    = v_disciplina_id,
        fecha_programada = IFNULL(p_fecha_programada, fecha_programada),
        titulo = IF(p_titulo IS NULL, titulo, NULLIF(TRIM(p_titulo), '')),
        notas  = IF(p_notas IS NULL, notas, NULLIF(TRIM(p_notas), ''))
    WHERE id = p_entrenamiento_id;

    IF p_bloques IS NOT NULL THEN
        IF JSON_TYPE(p_bloques) <> 'ARRAY' OR JSON_LENGTH(p_bloques) = 0 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Debe haber al menos un bloque';
        END IF;

        IF EXISTS (
            SELECT 1 FROM JSON_TABLE(p_bloques, '$[*]' COLUMNS (
                tiene_series INT EXISTS PATH '$.series[0]'
            )) AS j
            WHERE j.tiene_series = 0
        ) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Todos los bloques necesitan al menos una serie';
        END IF;

        IF EXISTS (
            SELECT 1 FROM JSON_TABLE(p_bloques, '$[*].series[*]' COLUMNS (
                ejercicio VARCHAR(100) PATH '$.ejercicio' ERROR ON ERROR
            )) AS j
            LEFT JOIN ejercicios e ON e.nombre = j.ejercicio
            WHERE j.ejercicio IS NOT NULL AND e.id IS NULL
        ) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Algún ejercicio no existe en el catálogo';
        END IF;

    -- Las series se borran en cascada
        DELETE FROM bloques WHERE entrenamiento_id = p_entrenamiento_id;

        -- El orden sale de la posición en el JSON
        INSERT INTO bloques (entrenamiento_id, orden, nombre, vueltas)
        SELECT p_entrenamiento_id, j.orden, j.nombre, IFNULL(j.vueltas, 1)
        FROM JSON_TABLE(p_bloques, '$[*]' COLUMNS (
            orden   FOR ORDINALITY,
            nombre  VARCHAR(100) PATH '$.nombre'  ERROR ON ERROR,
            vueltas INT          PATH '$.vueltas' ERROR ON ERROR
        )) AS j;

        INSERT INTO series (entrenamiento_id, bloque_orden, orden, ejercicio_id, cantidad_series,
                            tipo_trabajo, valor_trabajo, tipo_descanso, valor_descanso, notas)
        SELECT p_entrenamiento_id, j.bloque_orden, j.orden, e.id, IFNULL(j.cantidad, 1),
               UPPER(j.tipo_trabajo), j.valor_trabajo,
               UPPER(IFNULL(j.tipo_descanso, 'NINGUNO')), j.valor_descanso, j.notas
        FROM JSON_TABLE(p_bloques, '$[*]' COLUMNS (
            bloque_orden FOR ORDINALITY,
            NESTED PATH '$.series[*]' COLUMNS (
                orden          FOR ORDINALITY,
                ejercicio      VARCHAR(100) PATH '$.ejercicio'      ERROR ON ERROR,
                cantidad       INT          PATH '$.cantidad'       ERROR ON ERROR,
                tipo_trabajo   VARCHAR(15)  PATH '$.tipo_trabajo'   ERROR ON ERROR,
                valor_trabajo  INT          PATH '$.valor_trabajo'  ERROR ON ERROR,
                tipo_descanso  VARCHAR(15)  PATH '$.tipo_descanso'  ERROR ON ERROR,
                valor_descanso INT          PATH '$.valor_descanso' ERROR ON ERROR,
                notas          VARCHAR(255) PATH '$.notas'          ERROR ON ERROR
            )
        )) AS j
        LEFT JOIN ejercicios e ON e.nombre = j.ejercicio;
    END IF;

    -- Reglas de la disciplina (también si solo se ha cambiado la disciplina)
    IF EXISTS (
        SELECT 1 FROM series
        WHERE entrenamiento_id = p_entrenamiento_id
          AND ((NOT v_distancia AND (tipo_trabajo = 'DISTANCIA' OR tipo_descanso = 'DISTANCIA'))
            OR (NOT v_repeticiones AND tipo_trabajo = 'REPETICIONES')
            OR (v_ejercicio AND ejercicio_id IS NULL))
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Alguna serie no cumple las reglas de la disciplina';
    END IF;

    COMMIT;
END$$

DELIMITER ;
