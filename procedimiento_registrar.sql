USE planificador;

DROP PROCEDURE IF EXISTS sp_registrar_usuario;

DELIMITER $$

CREATE PROCEDURE sp_registrar_usuario(
    IN p_nombre_usuario   TEXT,
    IN p_email            TEXT,
    IN p_nombre_real      TEXT,
    IN p_primer_apellido  TEXT,
    IN p_segundo_apellido TEXT,
    IN p_passwd           TEXT
)
BEGIN
    DECLARE v_error TEXT;
    DECLARE v_salt  CHAR(32);
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR 1062
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error = MESSAGE_TEXT;

        IF RIGHT(v_error, 18) = 'uq_usuarios_email''' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'El email ya está registrado';
        ELSE
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'El nombre de usuario ya existe';
        END IF;
    END;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    SET p_nombre_usuario = TRIM(p_nombre_usuario);
    SET p_email          = LOWER(TRIM(p_email));

    IF p_nombre_usuario IS NULL
       OR p_nombre_usuario NOT REGEXP '^[A-Za-z0-9_.-]{3,32}$' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Usuario no válido: 3-32 caracteres (letras, números, _ . -)';
    END IF;

    IF p_email IS NULL
       OR CHAR_LENGTH(p_email) > 255
       OR p_email NOT REGEXP '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Email no válido';
    END IF;

    IF p_passwd IS NULL OR CHAR_LENGTH(p_passwd) NOT BETWEEN 8 AND 128 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La contraseña debe tener entre 8 y 128 caracteres';
    END IF;

    -- Salt aleatorio y distinto para cada usuario
    SET v_salt = HEX(RANDOM_BYTES(16));

    INSERT INTO usuarios (
        nombre_usuario, email_usuario, nombre_real,
        primer_apellido, segundo_apellido, salt, hash_passwd
    ) VALUES (
        p_nombre_usuario,
        p_email,
        NULLIF(TRIM(p_nombre_real), ''),
        NULLIF(TRIM(p_primer_apellido), ''),
        NULLIF(TRIM(p_segundo_apellido), ''),
        v_salt,
        SHA2(CONCAT(v_salt, p_passwd), 512)
    );
END$$

DELIMITER ;
