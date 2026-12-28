USE planificador;

DROP PROCEDURE IF EXISTS sp_login_usuario;

DELIMITER $$

CREATE PROCEDURE sp_login_usuario(
    IN p_identificador VARCHAR(255),  -- nombre de usuario o email
    IN p_passwd        VARCHAR(255)
)
BEGIN
    DECLARE v_usuario VARCHAR(32);

    -- MAX() hace que siempre haya una fila: NULL si no coincide nada
    SELECT MAX(nombre_usuario) INTO v_usuario
    FROM usuarios
    WHERE (nombre_usuario = TRIM(p_identificador)
           OR email_usuario = TRIM(p_identificador))
      AND hash_passwd = SHA2(CONCAT(salt, p_passwd), 512);

    IF v_usuario IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Usuario o contraseña incorrectos';
    END IF;

    SELECT nombre_usuario, email_usuario, nombre_real,
           primer_apellido, segundo_apellido, creado_en, es_admin
    FROM usuarios
    WHERE nombre_usuario = v_usuario;
END$$

DELIMITER ;
