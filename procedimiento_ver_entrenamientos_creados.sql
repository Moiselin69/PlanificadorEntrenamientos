USE planificador;

DROP PROCEDURE IF EXISTS sp_ver_entrenamientos_creados;

DELIMITER $$

CREATE PROCEDURE sp_ver_entrenamientos_creados(
    IN p_usuario VARCHAR(32),  -- el usuario con sesión iniciada
    IN p_desde   DATE,         -- NULL = sin límite inicial
    IN p_hasta   DATE          -- NULL = sin límite final
)
BEGIN
    IF p_desde > p_hasta THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rango de fechas no válido';
    END IF;

    SELECT e.id,
           e.fecha_programada,
           d.nombre AS disciplina,
           e.titulo,
           e.notas,
           (
               SELECT GROUP_CONCAT(eg.nombre_grupo ORDER BY eg.nombre_grupo SEPARATOR ', ')
               FROM entrenamiento_grupos eg
               WHERE eg.entrenamiento_id = e.id
           ) AS grupos,
           (
               SELECT GROUP_CONCAT(eu.nombre_usuario ORDER BY eu.nombre_usuario SEPARATOR ', ')
               FROM entrenamiento_usuarios eu
               WHERE eu.entrenamiento_id = e.id
           ) AS usuarios
    FROM entrenamientos e
    JOIN disciplinas d ON d.id = e.disciplina_id
    WHERE e.creado_por = p_usuario
      AND NOT e.es_plantilla
      AND (p_desde IS NULL OR e.fecha_programada >= p_desde)
      AND (p_hasta IS NULL OR e.fecha_programada <= p_hasta)
    ORDER BY e.fecha_programada, e.id;
END$$

DELIMITER ;
