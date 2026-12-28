USE planificador;

DROP PROCEDURE IF EXISTS sp_eliminar_miembro_grupo;
DROP PROCEDURE IF EXISTS sp_borrar_grupo;

DROP PROCEDURE IF EXISTS sp_eliminar_entrenador;

DELIMITER $$

CREATE PROCEDURE sp_eliminar_miembro_grupo(
    IN p_usuario        VARCHAR(32),  -- quien lo pide (sesión iniciada)
    IN p_nombre_grupo   TEXT,
    IN p_nombre_usuario TEXT          -- a quién se saca del grupo
)
BEGIN
    DECLARE v_grupo    VARCHAR(32);
    DECLARE v_rol      VARCHAR(15);
    DECLARE v_sucesor  VARCHAR(32);
    DECLARE v_creador  VARCHAR(32);
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    START TRANSACTION;

    -- Bloquea el grupo: las salidas se procesan de una en una
    SELECT MAX(nombre_grupo), MAX(creado_por) INTO v_grupo, v_creador
    FROM grupos
    WHERE nombre_grupo = p_nombre_grupo
    FOR UPDATE;

    -- Puede salir uno mismo, o un administrador puede expulsar
    IF NOT (IFNULL(p_usuario = p_nombre_usuario, FALSE) OR EXISTS (
        SELECT 1 FROM grupo_miembros
        WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_usuario
          AND rol = 'ADMINISTRADOR'
    )) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No puedes eliminar a este miembro';
    END IF;

    IF p_nombre_usuario = v_creador AND p_usuario <> v_creador THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No se puede expulsar al creador del grupo';
    END IF;

    SELECT MAX(rol) INTO v_rol
    FROM grupo_miembros
    WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_nombre_usuario;

    IF v_rol IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ese usuario no es miembro del grupo';
    END IF;

    -- Se lleva consigo su historial del grupo
    CALL sp_interno_conservar_historial(v_grupo, p_nombre_usuario);

    DELETE FROM grupo_miembros
    WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_nombre_usuario;

    -- Si el creador se va por su cuenta, pierde su protección
    IF p_nombre_usuario = v_creador THEN
        UPDATE grupos SET creado_por = NULL WHERE nombre_grupo = p_nombre_grupo;
    END IF;

    -- Se retiran del grupo los entrenamientos futuros que creó esa persona
    DELETE eg FROM entrenamiento_grupos eg
    JOIN entrenamientos e ON e.id = eg.entrenamiento_id
    WHERE eg.nombre_grupo = p_nombre_grupo
      AND e.creado_por = p_nombre_usuario
      AND e.fecha_programada > CURDATE();

    IF NOT EXISTS (SELECT 1 FROM grupo_miembros WHERE nombre_grupo = p_nombre_grupo) THEN
        -- Era el último miembro: se borra el grupo
        DELETE FROM grupos WHERE nombre_grupo = p_nombre_grupo;

    ELSEIF NOT EXISTS (SELECT 1 FROM grupo_miembros
                       WHERE nombre_grupo = p_nombre_grupo AND rol = 'ADMINISTRADOR') THEN
        -- No quedan administradores: asciende el miembro más antiguo
        SELECT nombre_usuario INTO v_sucesor
        FROM grupo_miembros
        WHERE nombre_grupo = p_nombre_grupo
        ORDER BY fecha_alta, nombre_usuario
        LIMIT 1;

        UPDATE grupo_miembros SET rol = 'ADMINISTRADOR'
        WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = v_sucesor;
    END IF;

    COMMIT;
END$$

CREATE PROCEDURE sp_borrar_grupo(
    IN p_usuario      VARCHAR(32),  -- quien lo pide (sesión iniciada)
    IN p_nombre_grupo TEXT
)
BEGIN
    DECLARE v_grupo   VARCHAR(32);
    DECLARE v_creador VARCHAR(32);
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    START TRANSACTION;

    SELECT MAX(nombre_grupo), MAX(creado_por) INTO v_grupo, v_creador
    FROM grupos
    WHERE nombre_grupo = p_nombre_grupo
    FOR UPDATE;

    -- Mientras el creador siga en el grupo, solo él puede borrarlo
    IF v_creador IS NOT NULL THEN
        IF IFNULL(p_usuario <> v_creador, TRUE) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Solo el creador puede borrar el grupo';
        END IF;
    ELSEIF NOT EXISTS (
        SELECT 1 FROM grupo_miembros
        WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_usuario
          AND rol = 'ADMINISTRADOR'
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Solo un administrador puede borrar el grupo';
    END IF;

    -- Cada miembro conserva su historial del grupo
    CALL sp_interno_conservar_historial(v_grupo, NULL);

    -- Miembros, peticiones y asignaciones se borran en cascada
    DELETE FROM grupos WHERE nombre_grupo = p_nombre_grupo;

    COMMIT;
END$$

-- Sirve para los dos casos: quitar un entrenador o quitar un deportista
CREATE PROCEDURE sp_eliminar_entrenador(
    IN p_usuario    VARCHAR(32),  -- quien lo pide (sesión iniciada)
    IN p_deportista TEXT,
    IN p_entrenador TEXT
)
BEGIN
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    IF p_usuario IS NULL OR p_deportista IS NULL OR p_entrenador IS NULL
       OR p_usuario NOT IN (p_deportista, p_entrenador) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No puedes eliminar esta relación';
    END IF;

    START TRANSACTION;

    DELETE FROM usuario_entrenadores
    WHERE nombre_deportista = p_deportista AND nombre_entrenador = p_entrenador;

    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Esa relación no existe';
    END IF;

    -- Se retiran al deportista los entrenamientos futuros que creó ese
    -- entrenador. Lo de hoy y lo pasado queda en su historial
    DELETE eu FROM entrenamiento_usuarios eu
    JOIN entrenamientos e ON e.id = eu.entrenamiento_id
    WHERE eu.nombre_usuario = p_deportista
      AND e.creado_por = p_entrenador
      AND e.fecha_programada > CURDATE();

    COMMIT;
END$$

DELIMITER ;
