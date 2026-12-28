USE planificador;

-- Uso interno: no dar permiso de ejecución a la cuenta de la aplicación
DROP PROCEDURE IF EXISTS sp_interno_lanzar_error;
DROP PROCEDURE IF EXISTS sp_interno_validar_modificable;
DROP PROCEDURE IF EXISTS sp_interno_conservar_historial;
DROP PROCEDURE IF EXISTS sp_interno_guardar_bloques;
DROP PROCEDURE IF EXISTS sp_interno_validar_disciplina;

DELIMITER $$

-- Relanza un error siempre como SQLSTATE 45000 y en español.
-- Los de SIGNAL (1644) ya traen su mensaje; el resto son de MySQL.
CREATE PROCEDURE sp_interno_lanzar_error(
    IN p_codigo INT,
    IN p_texto  TEXT
)
BEGIN
    DECLARE v_mensaje VARCHAR(128);

    SET v_mensaje = CASE
        WHEN p_codigo = 1644 THEN LEFT(p_texto, 128)
        WHEN p_codigo = 1048 THEN 'Falta un dato obligatorio'
        WHEN p_codigo = 1062 THEN 'Ese registro ya existe'
        WHEN p_codigo IN (1205, 1213) THEN 'Otra operación estaba usando estos datos. Inténtalo de nuevo'
        WHEN p_codigo IN (1264, 1690) THEN 'Algún número está fuera de rango'
        WHEN p_codigo IN (1292, 1411) THEN 'Alguna fecha no es válida'
        WHEN p_codigo = 1366 THEN 'Algún dato tiene un formato no válido'
        WHEN p_codigo = 1406 THEN 'Algún texto es demasiado largo'
        WHEN p_codigo = 1452 THEN 'Se hace referencia a un dato que no existe'
        WHEN p_codigo = 3819 THEN 'Algún dato no cumple las reglas'
        ELSE CONCAT('Error interno de la base de datos (código ', IFNULL(p_codigo, '?'), ')')
    END;

    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_mensaje;
END$$

-- Bloquea el entrenamiento y comprueba que p_usuario lo creó y que no es
-- historial: lo asignado para hoy o días pasados ya no se puede tocar.
-- Hay que llamarlo dentro de una transacción.
CREATE PROCEDURE sp_interno_validar_modificable(
    IN p_usuario          VARCHAR(32),
    IN p_entrenamiento_id INT
)
BEGIN
    DECLARE v_id    INT;
    DECLARE v_fecha DATE;

    SELECT MAX(id), MAX(fecha_programada) INTO v_id, v_fecha
    FROM entrenamientos
    WHERE id = p_entrenamiento_id AND creado_por = p_usuario
    FOR UPDATE;

    IF v_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El entrenamiento no existe o no es tuyo';
    END IF;

    IF v_fecha <= CURDATE() AND (
        EXISTS (SELECT 1 FROM entrenamiento_usuarios WHERE entrenamiento_id = v_id)
        OR EXISTS (SELECT 1 FROM entrenamiento_grupos WHERE entrenamiento_id = v_id)
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Un entrenamiento asignado para hoy o días pasados no se puede modificar';
    END IF;
END$$

-- Antes de que alguien pierda el grupo, pasa a su nombre los entrenamientos
-- del grupo de hoy o anteriores: los de su etapa en él y los que registró.
CREATE PROCEDURE sp_interno_conservar_historial(
    IN p_nombre_grupo   VARCHAR(32),
    IN p_nombre_usuario VARCHAR(32)   -- NULL = todos los miembros
)
BEGIN
    INSERT INTO entrenamiento_usuarios (entrenamiento_id, nombre_usuario)
    SELECT e.id, m.nombre_usuario
    FROM entrenamiento_grupos eg
    JOIN entrenamientos e ON e.id = eg.entrenamiento_id
    JOIN grupo_miembros m ON m.nombre_grupo = eg.nombre_grupo
    WHERE eg.nombre_grupo = p_nombre_grupo
      AND (p_nombre_usuario IS NULL OR m.nombre_usuario = p_nombre_usuario)
      AND e.fecha_programada <= CURDATE()
      AND (e.fecha_programada >= DATE(m.fecha_alta)
           OR EXISTS (SELECT 1 FROM entrenamientos_realizados r
                      WHERE r.entrenamiento_id = e.id
                        AND r.nombre_usuario = m.nombre_usuario))
      AND NOT EXISTS (SELECT 1 FROM entrenamiento_usuarios eu
                      WHERE eu.entrenamiento_id = e.id
                        AND eu.nombre_usuario = m.nombre_usuario);
END$$

-- Valida el JSON y sustituye TODOS los bloques y series del entrenamiento.
-- Hay que llamarlo dentro de una transacción.
CREATE PROCEDURE sp_interno_guardar_bloques(
    IN p_entrenamiento_id INT,
    IN p_bloques          LONGTEXT
)
BEGIN
    DECLARE v_bloques JSON;
    DECLARE v_error   VARCHAR(128);

    IF p_bloques IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Debe haber al menos un bloque';
    END IF;

    IF NOT JSON_VALID(p_bloques) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Los bloques no son un JSON válido';
    END IF;

    SET v_bloques = p_bloques;

    IF JSON_TYPE(v_bloques) <> 'ARRAY' OR JSON_LENGTH(v_bloques) = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Debe haber al menos un bloque';
    END IF;

    -- Primer error en los bloques. Un campo ausente equivale a null.
    SET v_error = (
        SELECT CONCAT('Bloque ', t.num_bloque, ': ', t.error)
        FROM (
            SELECT j.num_bloque,
                   CASE
                       WHEN JSON_TYPE(j.bloque) <> 'OBJECT' THEN 'formato no válido'
                       WHEN JSON_LENGTH(JSON_REMOVE(j.bloque, '$.nombre', '$.vueltas', '$.series')) > 0
                           THEN 'tiene campos desconocidos'
                       WHEN IFNULL(JSON_TYPE(j.nombre), 'NULL') NOT IN ('NULL', 'STRING')
                           THEN 'el nombre debe ser un texto'
                       WHEN CHAR_LENGTH(JSON_UNQUOTE(j.nombre)) > 100
                           THEN 'el nombre supera los 100 caracteres'
                       WHEN IFNULL(JSON_TYPE(j.vueltas), 'NULL') NOT IN ('NULL', 'INTEGER')
                            OR (JSON_TYPE(j.vueltas) = 'INTEGER'
                                AND (j.vueltas < 1 OR j.vueltas > 2147483647))
                           THEN 'las vueltas deben ser un número entero positivo'
                       WHEN IFNULL(JSON_TYPE(j.series), 'NULL') <> 'ARRAY' OR JSON_LENGTH(j.series) = 0
                           THEN 'necesita al menos una serie'
                   END AS error
            FROM JSON_TABLE(v_bloques, '$[*]' COLUMNS (
                num_bloque FOR ORDINALITY,
                bloque     JSON PATH '$',
                nombre     JSON PATH '$.nombre',
                vueltas    JSON PATH '$.vueltas',
                series     JSON PATH '$.series'
            )) AS j
        ) AS t
        WHERE t.error IS NOT NULL
        ORDER BY t.num_bloque
        LIMIT 1
    );

    IF v_error IS NOT NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
    END IF;

    -- Primer error en las series
    SET v_error = (
        SELECT CONCAT('Bloque ', t.num_bloque, ', serie ', t.num_serie, ': ', t.error)
        FROM (
            SELECT j.num_bloque, j.num_serie,
                   CASE
                       WHEN JSON_TYPE(j.serie) <> 'OBJECT' THEN 'formato no válido'
                       WHEN JSON_LENGTH(JSON_REMOVE(j.serie, '$.ejercicio', '$.cantidad',
                                '$.tipo_trabajo', '$.valor_trabajo', '$.peso_kg',
                                '$.tipo_descanso', '$.valor_descanso', '$.notas')) > 0
                           THEN 'tiene campos desconocidos'
                       WHEN IFNULL(JSON_TYPE(j.ejercicio), 'NULL') NOT IN ('NULL', 'STRING')
                            OR IFNULL(JSON_TYPE(j.notas), 'NULL') NOT IN ('NULL', 'STRING')
                           THEN 'el ejercicio y las notas deben ser textos'
                       WHEN CHAR_LENGTH(JSON_UNQUOTE(j.notas)) > 255
                           THEN 'las notas superan los 255 caracteres'
                       WHEN JSON_TYPE(j.ejercicio) = 'STRING'
                            AND NOT EXISTS (SELECT 1 FROM ejercicios e
                                            WHERE e.nombre = JSON_UNQUOTE(j.ejercicio))
                           THEN 'el ejercicio no existe en el catálogo'
                       WHEN IFNULL(JSON_TYPE(j.cantidad), 'NULL') NOT IN ('NULL', 'INTEGER')
                            OR (JSON_TYPE(j.cantidad) = 'INTEGER'
                                AND (j.cantidad < 1 OR j.cantidad > 2147483647))
                           THEN 'la cantidad debe ser un número entero positivo'
                       WHEN IFNULL(UPPER(JSON_UNQUOTE(j.tipo_trabajo)), '')
                            NOT IN ('TIEMPO', 'DISTANCIA', 'REPETICIONES')
                           THEN 'el trabajo debe ser TIEMPO, DISTANCIA o REPETICIONES'
                       WHEN IFNULL(JSON_TYPE(j.valor_trabajo), 'NULL') <> 'INTEGER'
                            OR j.valor_trabajo < 1 OR j.valor_trabajo > 2147483647
                           THEN 'el valor del trabajo debe ser un número entero positivo'
                       WHEN IFNULL(JSON_TYPE(j.peso_kg), 'NULL') NOT IN ('NULL', 'INTEGER', 'DOUBLE', 'DECIMAL')
                            OR (JSON_TYPE(j.peso_kg) <> 'NULL'
                                AND (j.peso_kg < 0.01 OR j.peso_kg > 9999.99))
                           THEN 'el peso debe estar entre 0.01 y 9999.99 kg'
                       WHEN IF(IFNULL(JSON_TYPE(j.tipo_descanso), 'NULL') = 'NULL', 'NINGUNO',
                               UPPER(JSON_UNQUOTE(j.tipo_descanso)))
                            NOT IN ('TIEMPO', 'DISTANCIA', 'NINGUNO')
                           THEN 'el descanso debe ser TIEMPO, DISTANCIA o NINGUNO'
                       WHEN IF(IFNULL(JSON_TYPE(j.tipo_descanso), 'NULL') = 'NULL', 'NINGUNO',
                               UPPER(JSON_UNQUOTE(j.tipo_descanso))) = 'NINGUNO'
                           THEN IF(IFNULL(JSON_TYPE(j.valor_descanso), 'NULL') = 'NULL', NULL,
                                   'hay un valor de descanso sin su tipo')
                       WHEN IFNULL(JSON_TYPE(j.valor_descanso), 'NULL') <> 'INTEGER'
                            OR j.valor_descanso < 1 OR j.valor_descanso > 2147483647
                           THEN 'el valor del descanso debe ser un número entero positivo'
                   END AS error
            FROM JSON_TABLE(v_bloques, '$[*]' COLUMNS (
                num_bloque FOR ORDINALITY,
                NESTED PATH '$.series[*]' COLUMNS (
                    num_serie      FOR ORDINALITY,
                    serie          JSON PATH '$',
                    ejercicio      JSON PATH '$.ejercicio',
                    cantidad       JSON PATH '$.cantidad',
                    tipo_trabajo   JSON PATH '$.tipo_trabajo',
                    valor_trabajo  JSON PATH '$.valor_trabajo',
                    peso_kg        JSON PATH '$.peso_kg',
                    tipo_descanso  JSON PATH '$.tipo_descanso',
                    valor_descanso JSON PATH '$.valor_descanso',
                    notas          JSON PATH '$.notas'
                )
            )) AS j
        ) AS t
        WHERE t.error IS NOT NULL
        ORDER BY t.num_bloque, t.num_serie
        LIMIT 1
    );

    IF v_error IS NOT NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
    END IF;

    -- Las series se borran en cascada
    DELETE FROM bloques WHERE entrenamiento_id = p_entrenamiento_id;

    -- El orden sale de la posición en el JSON
    INSERT INTO bloques (entrenamiento_id, orden, nombre, vueltas)
    SELECT p_entrenamiento_id, j.orden, j.nombre, IFNULL(j.vueltas, 1)
    FROM JSON_TABLE(v_bloques, '$[*]' COLUMNS (
        orden   FOR ORDINALITY,
        nombre  VARCHAR(100) PATH '$.nombre'  ERROR ON ERROR,
        vueltas INT          PATH '$.vueltas' ERROR ON ERROR
    )) AS j;

    INSERT INTO series (entrenamiento_id, bloque_orden, orden, ejercicio_id, cantidad_series,
                        tipo_trabajo, valor_trabajo, peso_kg, tipo_descanso, valor_descanso, notas)
    SELECT p_entrenamiento_id, j.bloque_orden, j.orden, e.id, IFNULL(j.cantidad, 1),
           UPPER(j.tipo_trabajo), j.valor_trabajo, j.peso_kg,
           UPPER(IFNULL(j.tipo_descanso, 'NINGUNO')), j.valor_descanso, j.notas
    FROM JSON_TABLE(v_bloques, '$[*]' COLUMNS (
        bloque_orden FOR ORDINALITY,
        NESTED PATH '$.series[*]' COLUMNS (
            orden          FOR ORDINALITY,
            ejercicio      VARCHAR(100) PATH '$.ejercicio'      ERROR ON ERROR,
            cantidad       INT          PATH '$.cantidad'       ERROR ON ERROR,
            tipo_trabajo   VARCHAR(15)  PATH '$.tipo_trabajo'   ERROR ON ERROR,
            valor_trabajo  INT          PATH '$.valor_trabajo'  ERROR ON ERROR,
            peso_kg        DECIMAL(6,2) PATH '$.peso_kg'        ERROR ON ERROR,
            tipo_descanso  VARCHAR(15)  PATH '$.tipo_descanso'  ERROR ON ERROR,
            valor_descanso INT          PATH '$.valor_descanso' ERROR ON ERROR,
            notas          VARCHAR(255) PATH '$.notas'          ERROR ON ERROR
        )
    )) AS j
    LEFT JOIN ejercicios e ON e.nombre = j.ejercicio;
END$$

-- Comprueba las series guardadas contra las reglas de la disciplina
CREATE PROCEDURE sp_interno_validar_disciplina(
    IN p_entrenamiento_id INT
)
BEGIN
    IF EXISTS (
        SELECT 1
        FROM series s
        JOIN entrenamientos e ON e.id = s.entrenamiento_id
        JOIN disciplinas d    ON d.id = e.disciplina_id
        WHERE s.entrenamiento_id = p_entrenamiento_id
          AND ((NOT d.permite_distancia AND (s.tipo_trabajo = 'DISTANCIA' OR s.tipo_descanso = 'DISTANCIA'))
            OR (NOT d.permite_repeticiones AND s.tipo_trabajo = 'REPETICIONES')
            OR (NOT d.permite_peso AND s.peso_kg IS NOT NULL)
            OR (d.requiere_ejercicio AND s.ejercicio_id IS NULL))
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Alguna serie no cumple las reglas de la disciplina';
    END IF;
END$$

DELIMITER ;
