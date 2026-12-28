USE planificador;

DROP PROCEDURE IF EXISTS sp_ver_entrenamientos_creados;

DELIMITER $$

CREATE PROCEDURE sp_ver_entrenamientos_creados(
    IN p_usuario VARCHAR(32),  -- el usuario con sesión iniciada
    IN p_desde   TEXT,         -- 'AAAA-MM-DD'; NULL = sin límite inicial
    IN p_hasta   TEXT          -- 'AAAA-MM-DD'; NULL = sin límite final
)
BEGIN
    DECLARE v_desde DATE;
    DECLARE v_hasta DATE;
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    SET v_desde = p_desde;
    SET v_hasta = p_hasta;

    IF v_desde > v_hasta THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rango de fechas no válido';
    END IF;

    -- grupos y usuarios son listas JSON
    SELECT e.id,
           e.fecha_programada,
           d.nombre AS disciplina,
           e.titulo,
           e.notas,
           IFNULL((
               SELECT JSON_ARRAYAGG(eg.nombre_grupo)
               FROM entrenamiento_grupos eg
               WHERE eg.entrenamiento_id = e.id
           ), JSON_ARRAY()) AS grupos,
           IFNULL((
               SELECT JSON_ARRAYAGG(eu.nombre_usuario)
               FROM entrenamiento_usuarios eu
               WHERE eu.entrenamiento_id = e.id
           ), JSON_ARRAY()) AS usuarios
    FROM entrenamientos e
    JOIN disciplinas d ON d.id = e.disciplina_id
    WHERE e.creado_por = p_usuario
      AND NOT e.es_plantilla
      AND (v_desde IS NULL OR e.fecha_programada >= v_desde)
      AND (v_hasta IS NULL OR e.fecha_programada <= v_hasta)
    ORDER BY e.fecha_programada, e.id;
END$$

DELIMITER ;
