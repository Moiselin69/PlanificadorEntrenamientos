USE planificador;

DROP PROCEDURE IF EXISTS sp_ver_entrenamientos_asignados;

DELIMITER $$

CREATE PROCEDURE sp_ver_entrenamientos_asignados(
    IN p_usuario VARCHAR(32),  -- el usuario con sesión iniciada
    IN p_desde   DATE,
    IN p_hasta   DATE          -- ambas fechas incluidas
)
BEGIN
    IF p_desde IS NULL OR p_hasta IS NULL OR p_desde > p_hasta THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rango de fechas no válido';
    END IF;

    SELECT e.id,
           e.fecha_programada,
           d.nombre AS disciplina,
           e.titulo,
           e.notas,
           e.creado_por,
           EXISTS (
               SELECT 1 FROM entrenamiento_usuarios eu
               WHERE eu.entrenamiento_id = e.id
                 AND eu.nombre_usuario = p_usuario
           ) AS asignado_directamente,
           (
               SELECT GROUP_CONCAT(eg.nombre_grupo ORDER BY eg.nombre_grupo SEPARATOR ', ')
               FROM entrenamiento_grupos eg
               JOIN grupo_miembros m ON m.nombre_grupo = eg.nombre_grupo
               WHERE eg.entrenamiento_id = e.id
                 AND m.nombre_usuario = p_usuario
           ) AS grupos
    FROM entrenamientos e
    JOIN disciplinas d ON d.id = e.disciplina_id
    WHERE e.fecha_programada BETWEEN p_desde AND p_hasta
    HAVING asignado_directamente = 1 OR grupos IS NOT NULL
    ORDER BY e.fecha_programada, e.id;
END$$

DELIMITER ;
