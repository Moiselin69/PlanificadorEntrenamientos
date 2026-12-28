USE planificador;

DROP PROCEDURE IF EXISTS sp_login_usuario;

DELIMITER $$

CREATE PROCEDURE sp_login_usuario(
    IN p_identificador TEXT,  -- nombre de usuario o email
    IN p_passwd        TEXT
)
BEGIN
    DECLARE c_max_intentos INT DEFAULT 10;  -- fallos permitidos por cuenta y día
    DECLARE v_usuario  VARCHAR(32);
    DECLARE v_correcta BOOLEAN;
    DECLARE v_fallos   INT;
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    -- Un nombre de usuario no puede llevar @, así que nunca coincide con un email ajeno
    SELECT MAX(nombre_usuario) INTO v_usuario
    FROM usuarios
    WHERE nombre_usuario = TRIM(p_identificador)
       OR email_usuario = TRIM(p_identificador);

    IF v_usuario IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Usuario o contraseña incorrectos';
    END IF;

    START TRANSACTION;

    -- Bloquea la cuenta: varios intentos a la vez no se saltan el límite
    SELECT IFNULL(hash_passwd = SHA2(CONCAT(salt, p_passwd), 512), FALSE),
           IF(ultimo_fallo = CURDATE(), intentos_fallidos, 0)
    INTO v_correcta, v_fallos
    FROM usuarios
    WHERE nombre_usuario = v_usuario
    FOR UPDATE;

    IF v_fallos >= c_max_intentos THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Demasiados intentos fallidos hoy. Vuelve a intentarlo mañana';
    END IF;

    IF NOT v_correcta THEN
        UPDATE usuarios
        SET intentos_fallidos = v_fallos + 1,
            ultimo_fallo = CURDATE()
        WHERE nombre_usuario = v_usuario;

        -- Se confirma antes de lanzar el error, o el intento no contaría
        COMMIT;

        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Usuario o contraseña incorrectos';
    END IF;

    UPDATE usuarios
    SET intentos_fallidos = 0, ultimo_fallo = NULL
    WHERE nombre_usuario = v_usuario;

    COMMIT;

    SELECT nombre_usuario, email_usuario, nombre_real,
           primer_apellido, segundo_apellido, creado_en, es_admin
    FROM usuarios
    WHERE nombre_usuario = v_usuario;
END$$

DELIMITER ;
