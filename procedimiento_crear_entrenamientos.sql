USE planificador;

DROP PROCEDURE IF EXISTS sp_crear_entrenamiento;
DROP PROCEDURE IF EXISTS sp_interno_crear_entrenamiento;
 
DELIMITER $$
 
-- Uso interno: no dar permiso de ejecución a la cuenta de la aplicación
CREATE PROCEDURE sp_interno_crear_entrenamiento(
    IN  p_usuario          VARCHAR(32),
    IN  p_disciplina       VARCHAR(50),
    IN  p_fecha_programada DATE,
    IN  p_titulo           VARCHAR(150),
    IN  p_notas            TEXT,
    IN  p_bloques          JSON,
    IN  p_es_plantilla     BOOLEAN,
    OUT p_entrenamiento_id INT
)
BEGIN
    DECLARE v_disciplina_id INT;
    DECLARE v_distancia     BOOLEAN;
    DECLARE v_repeticiones  BOOLEAN;
    DECLARE v_ejercicio     BOOLEAN;
 
    -- Ante cualquier error se deshace todo
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_entrenamiento_id = NULL;
        RESIGNAL;
    END;
 
    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_usuario) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El usuario no existe';
    END IF;
 
    SELECT MAX(id), MAX(permite_distancia), MAX(permite_repeticiones), MAX(requiere_ejercicio)
    INTO v_disciplina_id, v_distancia, v_repeticiones, v_ejercicio
    FROM disciplinas
    WHERE nombre = TRIM(p_disciplina);
 
    IF v_disciplina_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La disciplina no existe';
    END IF;
 
    IF NOT p_es_plantilla AND p_fecha_programada IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La fecha programada es obligatoria';
    END IF;
 
    IF p_bloques IS NULL OR JSON_TYPE(p_bloques) <> 'ARRAY' OR JSON_LENGTH(p_bloques) = 0 THEN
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
 
    START TRANSACTION;
 
    INSERT INTO entrenamientos (creado_por, disciplina_id, es_plantilla,
                                fecha_programada, titulo, notas)
    VALUES (p_usuario, v_disciplina_id, p_es_plantilla,
            IF(p_es_plantilla, NULL, p_fecha_programada),
            NULLIF(TRIM(p_titulo), ''), NULLIF(TRIM(p_notas), ''));
 
    SET p_entrenamiento_id = LAST_INSERT_ID();
 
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
 
    -- Reglas de la disciplina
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
 
CREATE PROCEDURE sp_crear_entrenamiento(
    IN  p_usuario          VARCHAR(32),
    IN  p_disciplina       VARCHAR(50),
    IN  p_fecha_programada DATE,
    IN  p_titulo           VARCHAR(150),
    IN  p_notas            TEXT,
    IN  p_bloques          JSON,
    OUT p_entrenamiento_id INT
)
BEGIN
    CALL sp_interno_crear_entrenamiento(p_usuario, p_disciplina, p_fecha_programada,
        p_titulo, p_notas, p_bloques, FALSE, p_entrenamiento_id);
END$$

DELIMITER ;
