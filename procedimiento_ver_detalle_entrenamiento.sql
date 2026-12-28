USE planificador;

DROP PROCEDURE IF EXISTS sp_ver_detalle_entrenamiento;

DELIMITER $$

CREATE PROCEDURE sp_ver_detalle_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- el usuario con sesión iniciada
    IN p_entrenamiento_id INT
)
BEGIN
    -- Puede verlo quien lo creó o quien lo tiene asignado
    IF NOT EXISTS (
        SELECT 1 FROM entrenamientos e
        WHERE e.id = p_entrenamiento_id
          AND (
              e.creado_por = p_usuario
              OR EXISTS (SELECT 1 FROM entrenamiento_usuarios eu
                         WHERE eu.entrenamiento_id = e.id
                           AND eu.nombre_usuario = p_usuario)
              OR EXISTS (SELECT 1 FROM entrenamiento_grupos eg
                         JOIN grupo_miembros m ON m.nombre_grupo = eg.nombre_grupo
                         WHERE eg.entrenamiento_id = e.id
                           AND m.nombre_usuario = p_usuario)
          )
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El entrenamiento no existe o no tienes acceso';
    END IF;

    -- Resultado 1: cabecera
    SELECT e.id, e.fecha_programada, e.es_plantilla, d.nombre AS disciplina,
           e.titulo, e.notas, e.creado_por, e.creado_en
    FROM entrenamientos e
    JOIN disciplinas d ON d.id = e.disciplina_id
    WHERE e.id = p_entrenamiento_id;

    -- Resultado 2: una fila por serie, en orden
    SELECT b.orden  AS bloque_orden,
           b.nombre AS bloque_nombre,
           b.vueltas,
           s.orden  AS serie_orden,
           ej.nombre AS ejercicio,
           s.cantidad_series,
           s.tipo_trabajo,
           s.valor_trabajo,       -- segundos, metros o repeticiones, según el tipo
           s.peso_kg,
           s.tipo_descanso,
           s.valor_descanso,      -- segundos o metros, según el tipo
           s.notas AS serie_notas
    FROM bloques b
    JOIN series s ON s.entrenamiento_id = b.entrenamiento_id
                 AND s.bloque_orden = b.orden
    LEFT JOIN ejercicios ej ON ej.id = s.ejercicio_id
    WHERE b.entrenamiento_id = p_entrenamiento_id
    ORDER BY b.orden, s.orden;
END$$

DELIMITER ;
