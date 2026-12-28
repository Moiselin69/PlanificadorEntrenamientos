USE planificador;

DROP PROCEDURE IF EXISTS sp_ver_mis_entrenadores_deportistas;

DELIMITER $$

CREATE PROCEDURE sp_ver_mis_entrenadores_deportistas(
    IN p_usuario VARCHAR(32)  -- el usuario con sesión iniciada
)
BEGIN
    -- Mis entrenadores
    SELECT u.nombre_usuario,
           u.nombre_real,
           u.primer_apellido,
           u.segundo_apellido,
           ue.fecha_permiso AS desde
    FROM usuario_entrenadores ue
    JOIN usuarios u ON u.nombre_usuario = ue.nombre_entrenador
    WHERE ue.nombre_deportista = p_usuario
    ORDER BY u.nombre_usuario;

    -- Mis deportistas
    SELECT u.nombre_usuario,
           u.nombre_real,
           u.primer_apellido,
           u.segundo_apellido,
           ue.fecha_permiso AS desde
    FROM usuario_entrenadores ue
    JOIN usuarios u ON u.nombre_usuario = ue.nombre_deportista
    WHERE ue.nombre_entrenador = p_usuario
    ORDER BY u.nombre_usuario;
END$$

DELIMITER ;
