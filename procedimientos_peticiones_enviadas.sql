USE planificador;

DROP PROCEDURE IF EXISTS sp_listar_peticiones_enviadas;

DELIMITER $$

-- Peticiones que esperan respuesta de la otra parte. Para cancelarlas:
-- sp_responder_peticion_grupo / sp_responder_peticion_entrenador con FALSE
CREATE PROCEDURE sp_listar_peticiones_enviadas(
    IN p_usuario VARCHAR(32)  -- el usuario con sesión iniciada
)
BEGIN
    -- Mis solicitudes y las invitaciones de los grupos que administro
    SELECT p.nombre_grupo, p.nombre_usuario, p.tipo, p.enviada_por, p.rol, p.creada_en
    FROM peticiones_grupo p
    WHERE (p.tipo = 'SOLICITUD' AND p.nombre_usuario = p_usuario)
       OR (p.tipo = 'INVITACION' AND EXISTS (
              SELECT 1 FROM grupo_miembros m
              WHERE m.nombre_grupo = p.nombre_grupo AND m.nombre_usuario = p_usuario
                AND m.rol = 'ADMINISTRADOR'))
    ORDER BY p.creada_en;

    -- Peticiones de entrenador
    SELECT nombre_deportista, nombre_entrenador, creada_en
    FROM peticiones_entrenador
    WHERE enviada_por = p_usuario
    ORDER BY creada_en;
END$$

DELIMITER ;
