USE planificador;

-- Procedimientos reservados a los administradores de la aplicación.
-- p_admin lo debe rellenar la aplicación con el usuario de la sesión.
--
-- El primer administrador se nombra a mano, desde una cuenta de MySQL
-- con permisos sobre la tabla:
--   UPDATE usuarios SET es_admin = TRUE WHERE nombre_usuario = 'moises';

DROP PROCEDURE IF EXISTS sp_admin_eliminar_usuario;
DROP PROCEDURE IF EXISTS sp_admin_cambiar_passwd;
DROP PROCEDURE IF EXISTS sp_admin_crear_ejercicio;
DROP PROCEDURE IF EXISTS sp_admin_crear_disciplina;

DELIMITER $$

-- Borra la cuenta y TODOS los entrenamientos creados por ella
CREATE PROCEDURE sp_admin_eliminar_usuario(
    IN p_admin   VARCHAR(32),
    IN p_usuario VARCHAR(32)
)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_admin AND es_admin) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Acción reservada a administradores';
    END IF;

    -- Así siempre queda al menos un administrador
    IF p_admin = p_usuario THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No puedes eliminar tu propia cuenta';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_usuario) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El usuario no existe';
    END IF;

    START TRANSACTION;

    -- Grupos en los que es el único miembro: se borran
    DELETE g FROM grupos g
    WHERE EXISTS (SELECT 1 FROM grupo_miembros m
                  WHERE m.nombre_grupo = g.nombre_grupo AND m.nombre_usuario = p_usuario)
      AND NOT EXISTS (SELECT 1 FROM grupo_miembros m
                      WHERE m.nombre_grupo = g.nombre_grupo AND m.nombre_usuario <> p_usuario);

    -- Grupos que se quedarían sin administrador: asciende el más antiguo
    UPDATE grupo_miembros gm
    JOIN (
        SELECT nombre_grupo, nombre_usuario,
               ROW_NUMBER() OVER (PARTITION BY nombre_grupo
                                  ORDER BY fecha_alta, nombre_usuario) AS posicion
        FROM grupo_miembros
        WHERE nombre_usuario <> p_usuario
          AND nombre_grupo IN (SELECT nombre_grupo FROM grupo_miembros
                               WHERE nombre_usuario = p_usuario AND rol = 'ADMINISTRADOR')
          AND nombre_grupo NOT IN (SELECT nombre_grupo FROM grupo_miembros
                                   WHERE nombre_usuario <> p_usuario AND rol = 'ADMINISTRADOR')
    ) AS sucesor
      ON sucesor.nombre_grupo = gm.nombre_grupo
     AND sucesor.nombre_usuario = gm.nombre_usuario
    SET gm.rol = 'ADMINISTRADOR'
    WHERE sucesor.posicion = 1;

    -- Sus entrenamientos (bloques, series y asignaciones caen en cascada)
    DELETE FROM entrenamientos WHERE creado_por = p_usuario;

    -- Membresías, peticiones y entrenadores caen en cascada
    DELETE FROM usuarios WHERE nombre_usuario = p_usuario;

    COMMIT;
END$$

CREATE PROCEDURE sp_admin_cambiar_passwd(
    IN p_admin        VARCHAR(32),
    IN p_usuario      VARCHAR(32),
    IN p_passwd_nueva VARCHAR(255)
)
BEGIN
    DECLARE v_salt CHAR(32);

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_admin AND es_admin) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Acción reservada a administradores';
    END IF;

    IF p_passwd_nueva IS NULL OR CHAR_LENGTH(p_passwd_nueva) NOT BETWEEN 8 AND 128 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La contraseña debe tener entre 8 y 128 caracteres';
    END IF;

    SET v_salt = HEX(RANDOM_BYTES(16));

    UPDATE usuarios
    SET salt = v_salt,
        hash_passwd = SHA2(CONCAT(v_salt, p_passwd_nueva), 512)
    WHERE nombre_usuario = p_usuario;

    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El usuario no existe';
    END IF;
END$$

CREATE PROCEDURE sp_admin_crear_ejercicio(
    IN p_admin  VARCHAR(32),
    IN p_nombre VARCHAR(100)
)
BEGIN
    DECLARE EXIT HANDLER FOR 1062
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ese ejercicio ya existe';

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_admin AND es_admin) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Acción reservada a administradores';
    END IF;

    IF p_nombre IS NULL OR TRIM(p_nombre) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El nombre es obligatorio';
    END IF;

    INSERT INTO ejercicios (nombre) VALUES (TRIM(p_nombre));
END$$

CREATE PROCEDURE sp_admin_crear_disciplina(
    IN p_admin                VARCHAR(32),
    IN p_nombre               VARCHAR(50),
    IN p_permite_distancia    BOOLEAN,
    IN p_permite_repeticiones BOOLEAN,
    IN p_requiere_ejercicio   BOOLEAN
)
BEGIN
    DECLARE EXIT HANDLER FOR 1062
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Esa disciplina ya existe';

    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE nombre_usuario = p_admin AND es_admin) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Acción reservada a administradores';
    END IF;

    IF p_nombre IS NULL OR TRIM(p_nombre) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El nombre es obligatorio';
    END IF;

    IF p_permite_distancia IS NULL OR p_permite_repeticiones IS NULL
       OR p_requiere_ejercicio IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Indica las tres opciones de la disciplina';
    END IF;

    INSERT INTO disciplinas (nombre, permite_distancia, permite_repeticiones, requiere_ejercicio)
    VALUES (TRIM(p_nombre), p_permite_distancia, p_permite_repeticiones, p_requiere_ejercicio);
END$$

DELIMITER ;
