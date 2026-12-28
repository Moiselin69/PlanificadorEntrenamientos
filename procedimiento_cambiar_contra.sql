USE planificador;

DROP PROCEDURE IF EXISTS sp_cambiar_passwd;

DELIMITER $$

CREATE PROCEDURE sp_cambiar_passwd(
    IN p_usuario       VARCHAR(32),  -- el usuario con sesión iniciada
    IN p_passwd_actual TEXT,
    IN p_passwd_nueva  TEXT
)
BEGIN
    DECLARE v_salt CHAR(32);
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    IF p_passwd_nueva IS NULL OR CHAR_LENGTH(p_passwd_nueva) NOT BETWEEN 8 AND 128 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La contraseña debe tener entre 8 y 128 caracteres';
    END IF;

    IF BINARY p_passwd_nueva = BINARY p_passwd_actual THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La contraseña nueva debe ser distinta de la actual';
    END IF;

    -- Salt nuevo en cada cambio
    SET v_salt = HEX(RANDOM_BYTES(16));

    -- Solo se actualiza si la contraseña actual es correcta
    UPDATE usuarios
    SET salt = v_salt,
        hash_passwd = SHA2(CONCAT(v_salt, p_passwd_nueva), 512)
    WHERE nombre_usuario = p_usuario
      AND hash_passwd = SHA2(CONCAT(salt, p_passwd_actual), 512);

    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La contraseña actual no es correcta';
    END IF;
END$$

DELIMITER ;
