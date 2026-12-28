USE planificador;

DROP PROCEDURE IF EXISTS sp_listar_peticiones_enviadas;
DROP PROCEDURE IF EXISTS sp_cancelar_peticion_grupo;
DROP PROCEDURE IF EXISTS sp_cancelar_peticion_entrenador;

DELIMITER $$

CREATE PROCEDURE sp_listar_peticiones_enviadas(
    IN p_usuario VARCHAR(32)  -- el usuario con sesión iniciada
)
BEGIN
    -- Solicitudes e invitaciones a grupos
    SELECT nombre_grupo, nombre_usuario, rol, creada_en
    FROM peticiones_grupo
    WHERE enviada_por = p_usuario
    ORDER BY creada_en;

    -- Peticiones de entrenador
    SELECT nombre_deportista, nombre_entrenador, creada_en
    FROM peticiones_entrenador
    WHERE enviada_por = p_usuario
    ORDER BY creada_en;
END$$

CREATE PROCEDURE sp_cancelar_peticion_grupo(
    IN p_usuario        VARCHAR(32),  -- quien la envió (sesión iniciada)
    IN p_nombre_grupo   VARCHAR(32),
    IN p_nombre_usuario VARCHAR(32)   -- quien entraría en el grupo
)
BEGIN
    DELETE FROM peticiones_grupo
    WHERE nombre_grupo = p_nombre_grupo
      AND nombre_usuario = p_nombre_usuario
      AND enviada_por = p_usuario;

    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'No tienes ninguna petición pendiente así';
    END IF;
END$$

CREATE PROCEDURE sp_cancelar_peticion_entrenador(
    IN p_usuario    VARCHAR(32),  -- quien la envió (sesión iniciada)
    IN p_deportista VARCHAR(32),
    IN p_entrenador VARCHAR(32)
)
BEGIN
    DELETE FROM peticiones_entrenador
    WHERE nombre_deportista = p_deportista
      AND nombre_entrenador = p_entrenador
      AND enviada_por = p_usuario;

    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'No tienes ninguna petición pendiente así';
    END IF;
END$$

DELIMITER ;
