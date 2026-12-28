USE planificador;

DROP PROCEDURE IF EXISTS sp_cambiar_passwd;

DELIMITER $$

CREATE PROCEDURE sp_cambiar_passwd(
    IN p_usuario       VARCHAR(32),  -- el usuario con sesión iniciada
    IN p_passwd_actual VARCHAR(255),
    IN p_passwd_nueva  VARCHAR(255)
)
BEGIN
    DECLARE v_salt CHAR(32);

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
