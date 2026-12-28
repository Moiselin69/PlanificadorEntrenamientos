USE planificador;

DROP PROCEDURE IF EXISTS sp_cambiar_rol;

DELIMITER $$

CREATE PROCEDURE sp_cambiar_rol(
    IN p_usuario        VARCHAR(32),  -- quien lo pide (sesión iniciada)
    IN p_nombre_grupo   VARCHAR(32),
    IN p_nombre_usuario VARCHAR(32),  -- a quién se le cambia el rol
    IN p_rol            VARCHAR(15)
)
BEGIN
    DECLARE v_creador VARCHAR(32);
    DECLARE v_rol     VARCHAR(15);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    SET p_rol = UPPER(TRIM(p_rol));

    IF p_rol IS NULL OR p_rol NOT IN ('ENTRENADOR', 'DEPORTISTA', 'ADMINISTRADOR') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rol no válido';
    END IF;

    START TRANSACTION;

    -- Bloquea el grupo para que no cambien los administradores a la vez
    SELECT MAX(creado_por) INTO v_creador
    FROM grupos
    WHERE nombre_grupo = p_nombre_grupo
    FOR UPDATE;

    IF p_nombre_usuario = v_creador THEN
        -- El rol del creador solo lo cambia él mismo
        IF IFNULL(p_usuario <> v_creador, TRUE) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'No se puede cambiar el rol del creador del grupo';
        END IF;
    ELSEIF NOT EXISTS (
        SELECT 1 FROM grupo_miembros
        WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_usuario
          AND rol = 'ADMINISTRADOR'
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Solo un administrador puede cambiar roles';
    END IF;

    SELECT MAX(rol) INTO v_rol
    FROM grupo_miembros
    WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_nombre_usuario;

    IF v_rol IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ese usuario no es miembro del grupo';
    END IF;

    IF v_rol = 'ADMINISTRADOR' AND p_rol <> 'ADMINISTRADOR'
       AND (SELECT COUNT(*) FROM grupo_miembros
            WHERE nombre_grupo = p_nombre_grupo AND rol = 'ADMINISTRADOR') = 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nombra antes otro administrador';
    END IF;

    UPDATE grupo_miembros SET rol = p_rol
    WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_nombre_usuario;

    -- Como deportista ya no puede asignar: se retira lo que asignó al grupo
    IF p_rol = 'DEPORTISTA' THEN
        DELETE eg FROM entrenamiento_grupos eg
        JOIN entrenamientos e ON e.id = eg.entrenamiento_id
        WHERE eg.nombre_grupo = p_nombre_grupo
          AND e.creado_por = p_nombre_usuario;
    END IF;

    COMMIT;
END$$

DELIMITER ;
