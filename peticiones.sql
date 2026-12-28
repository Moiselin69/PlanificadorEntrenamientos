USE planificador;

DROP PROCEDURE IF EXISTS sp_enviar_peticion_grupo;
DROP PROCEDURE IF EXISTS sp_responder_peticion_grupo;
DROP PROCEDURE IF EXISTS sp_enviar_peticion_entrenador;
DROP PROCEDURE IF EXISTS sp_responder_peticion_entrenador;
DROP PROCEDURE IF EXISTS sp_listar_peticiones;

DELIMITER $$

-- Pedir entrar en un grupo (p_nombre_usuario = p_usuario) o invitar a alguien
CREATE PROCEDURE sp_enviar_peticion_grupo(
    IN p_usuario        VARCHAR(32),  -- quien envía (sesión iniciada)
    IN p_nombre_grupo   TEXT,
    IN p_nombre_usuario TEXT,         -- quien entraría en el grupo
    IN p_rol            TEXT          -- solo se usa en invitaciones
)
BEGIN
    DECLARE v_rol  VARCHAR(15) DEFAULT 'DEPORTISTA';
    DECLARE v_tipo VARCHAR(10) DEFAULT 'SOLICITUD';
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR 1062
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ya hay una petición pendiente';

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    IF NOT EXISTS (SELECT 1 FROM grupos WHERE nombre_grupo = p_nombre_grupo) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El grupo no existe';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_usuario)
       OR NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_nombre_usuario) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El usuario no existe';
    END IF;

    IF EXISTS (SELECT 1 FROM grupo_miembros
               WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_nombre_usuario) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ese usuario ya es miembro del grupo';
    END IF;

    -- Invitación: solo un administrador, y puede elegir el rol
    IF p_usuario <> p_nombre_usuario THEN
        IF NOT EXISTS (SELECT 1 FROM grupo_miembros
                       WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_usuario
                         AND rol = 'ADMINISTRADOR') THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Solo un administrador puede invitar';
        END IF;

        SET p_rol = UPPER(TRIM(IFNULL(p_rol, 'DEPORTISTA')));

        IF p_rol NOT IN ('ENTRENADOR', 'DEPORTISTA', 'ADMINISTRADOR') THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rol no válido';
        END IF;

        SET v_rol  = p_rol;
        SET v_tipo = 'INVITACION';
    END IF;

    INSERT INTO peticiones_grupo (nombre_grupo, nombre_usuario, tipo, enviada_por, rol)
    VALUES (p_nombre_grupo, p_nombre_usuario, v_tipo, p_usuario, v_rol);
END$$

-- Una solicitud la acepta cualquier administrador; una invitación, el invitado.
-- Ambas las puede rechazar o cancelar el interesado o cualquier administrador.
CREATE PROCEDURE sp_responder_peticion_grupo(
    IN p_usuario        VARCHAR(32),  -- quien responde (sesión iniciada)
    IN p_nombre_grupo   TEXT,
    IN p_nombre_usuario TEXT,
    IN p_aceptar        BOOLEAN       -- TRUE acepta, FALSE rechaza o cancela
)
BEGIN
    DECLARE v_tipo  VARCHAR(10);
    DECLARE v_rol   VARCHAR(15);
    DECLARE v_admin BOOLEAN;
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    IF p_aceptar IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Indica si aceptas o rechazas';
    END IF;

    START TRANSACTION;

    -- Bloquea la petición para que no se responda dos veces a la vez
    SELECT MAX(tipo), MAX(rol) INTO v_tipo, v_rol
    FROM peticiones_grupo
    WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_nombre_usuario
    FOR UPDATE;

    IF v_tipo IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No existe esa petición';
    END IF;

    SET v_admin = EXISTS (SELECT 1 FROM grupo_miembros
                          WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_usuario
                            AND rol = 'ADMINISTRADOR');

    -- Solo pueden tocarla el interesado y los administradores
    IF NOT (IFNULL(p_usuario = p_nombre_usuario, FALSE) OR v_admin) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No puedes responder a esta petición';
    END IF;

    IF p_aceptar THEN
        IF v_tipo = 'SOLICITUD' THEN
            IF NOT v_admin THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La debe aceptar un administrador';
            END IF;
        ELSEIF p_usuario <> p_nombre_usuario THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La debe aceptar el usuario invitado';
        END IF;

        INSERT INTO grupo_miembros (nombre_grupo, nombre_usuario, rol)
        VALUES (p_nombre_grupo, p_nombre_usuario, v_rol);
    END IF;

    DELETE FROM peticiones_grupo
    WHERE nombre_grupo = p_nombre_grupo AND nombre_usuario = p_nombre_usuario;

    COMMIT;
END$$

CREATE PROCEDURE sp_enviar_peticion_entrenador(
    IN p_usuario    VARCHAR(32),  -- quien envía (sesión iniciada)
    IN p_deportista TEXT,
    IN p_entrenador TEXT
)
BEGIN
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR 1062
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ya hay una petición pendiente';

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    IF p_usuario IS NULL OR p_deportista IS NULL OR p_entrenador IS NULL
       OR p_usuario NOT IN (p_deportista, p_entrenador) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Solo puedes enviar peticiones en tu nombre';
    END IF;

    IF p_deportista = p_entrenador THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No puedes ser tu propio entrenador';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_deportista)
       OR NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_entrenador) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El usuario no existe';
    END IF;

    IF EXISTS (SELECT 1 FROM usuario_entrenadores
               WHERE nombre_deportista = p_deportista AND nombre_entrenador = p_entrenador) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ese entrenador ya está autorizado';
    END IF;

    INSERT INTO peticiones_entrenador (nombre_deportista, nombre_entrenador, enviada_por)
    VALUES (p_deportista, p_entrenador, p_usuario);
END$$

CREATE PROCEDURE sp_responder_peticion_entrenador(
    IN p_usuario    VARCHAR(32),  -- quien responde (sesión iniciada)
    IN p_deportista TEXT,
    IN p_entrenador TEXT,
    IN p_aceptar    BOOLEAN       -- TRUE acepta, FALSE rechaza o cancela
)
BEGIN
    DECLARE v_emisor VARCHAR(32);
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    IF p_aceptar IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Indica si aceptas o rechazas';
    END IF;

    IF p_usuario IS NULL OR p_deportista IS NULL OR p_entrenador IS NULL
       OR p_usuario NOT IN (p_deportista, p_entrenador) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No puedes responder a esta petición';
    END IF;

    START TRANSACTION;

    SELECT MAX(enviada_por) INTO v_emisor
    FROM peticiones_entrenador
    WHERE nombre_deportista = p_deportista AND nombre_entrenador = p_entrenador
    FOR UPDATE;

    IF v_emisor IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No existe esa petición';
    END IF;

    IF p_aceptar THEN
        IF p_usuario = v_emisor THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La debe aceptar la otra persona';
        END IF;

        INSERT INTO usuario_entrenadores (nombre_deportista, nombre_entrenador)
        VALUES (p_deportista, p_entrenador);
    END IF;

    DELETE FROM peticiones_entrenador
    WHERE nombre_deportista = p_deportista AND nombre_entrenador = p_entrenador;

    COMMIT;
END$$

-- Peticiones que el usuario tiene pendientes de responder
CREATE PROCEDURE sp_listar_peticiones(IN p_usuario VARCHAR(32))
BEGIN
    -- Invitaciones recibidas y solicitudes a grupos que administra
    SELECT p.nombre_grupo, p.nombre_usuario, p.tipo, p.enviada_por, p.rol, p.creada_en
    FROM peticiones_grupo p
    WHERE (p.tipo = 'INVITACION' AND p.nombre_usuario = p_usuario)
       OR (p.tipo = 'SOLICITUD' AND EXISTS (
              SELECT 1 FROM grupo_miembros m
              WHERE m.nombre_grupo = p.nombre_grupo AND m.nombre_usuario = p_usuario
                AND m.rol = 'ADMINISTRADOR'));

    -- Peticiones de entrenador
    SELECT nombre_deportista, nombre_entrenador, enviada_por, creada_en
    FROM peticiones_entrenador
    WHERE p_usuario IN (nombre_deportista, nombre_entrenador)
      AND enviada_por <> p_usuario;
END$$

DELIMITER ;
