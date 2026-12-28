USE planificador;

DROP PROCEDURE IF EXISTS sp_ver_mis_grupos;

DELIMITER $$

CREATE PROCEDURE sp_ver_mis_grupos(
    IN p_usuario VARCHAR(32)  -- el usuario con sesión iniciada
)
BEGIN
    -- "yo" limita a mis grupos; "m" recorre todos sus miembros
    SELECT g.nombre_grupo,
           g.descripcion,
           yo.rol AS mi_rol,
           m.nombre_usuario AS miembro,
           u.nombre_real,
           u.primer_apellido,
           u.segundo_apellido,
           m.rol AS rol_miembro,
           IFNULL(g.creado_por = m.nombre_usuario, FALSE) AS es_creador,
           m.fecha_alta
    FROM grupo_miembros yo
    JOIN grupos g         ON g.nombre_grupo = yo.nombre_grupo
    JOIN grupo_miembros m ON m.nombre_grupo = g.nombre_grupo
    JOIN usuarios u       ON u.nombre_usuario = m.nombre_usuario
    WHERE yo.nombre_usuario = p_usuario
    ORDER BY g.nombre_grupo,
             FIELD(m.rol, 'ADMINISTRADOR', 'ENTRENADOR', 'DEPORTISTA'),
             m.nombre_usuario;
END$$

DELIMITER ;
