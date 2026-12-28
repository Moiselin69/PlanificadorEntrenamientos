USE planificador;

DROP PROCEDURE IF EXISTS sp_crear_grupo;

DELIMITER $$

CREATE PROCEDURE sp_crear_grupo(
    IN p_usuario      VARCHAR(32),   -- creador (sesión iniciada)
    IN p_nombre_grupo TEXT,
    IN p_descripcion  TEXT
)
BEGIN
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR 1062
    BEGIN
        ROLLBACK;
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Ya existe un grupo con ese nombre';
    END;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    SET p_nombre_grupo = TRIM(p_nombre_grupo);

    IF p_nombre_grupo IS NULL
       OR CHAR_LENGTH(p_nombre_grupo) NOT BETWEEN 3 AND 32 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El nombre del grupo debe tener entre 3 y 32 caracteres';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_usuario) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El usuario no existe';
    END IF;

    START TRANSACTION;

    INSERT INTO grupos (nombre_grupo, descripcion, creado_por)
    VALUES (p_nombre_grupo, NULLIF(TRIM(p_descripcion), ''), p_usuario);

    -- El creador queda como administrador
    INSERT INTO grupo_miembros (nombre_grupo, nombre_usuario, rol)
    VALUES (p_nombre_grupo, p_usuario, 'ADMINISTRADOR');

    COMMIT;
END$$

DELIMITER ;
