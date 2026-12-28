USE planificador;

DROP PROCEDURE IF EXISTS sp_asignar_entrenamiento;

DELIMITER $$

CREATE PROCEDURE sp_asignar_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- quien asigna (sesión iniciada)
    IN p_entrenamiento_id INT,
    IN p_grupo            TEXT,         -- NULL si se asigna a una persona
    IN p_destinatario     TEXT          -- NULL si se asigna a un grupo
)
BEGIN
    DECLARE v_id           INT;
    DECLARE v_fecha        DATE;
    DECLARE v_es_plantilla BOOLEAN;
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

    DECLARE EXIT HANDLER FOR 1062
    BEGIN
        ROLLBACK;
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El entrenamiento ya estaba asignado';
    END;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_codigo = MYSQL_ERRNO, v_texto = MESSAGE_TEXT;
        ROLLBACK;
        CALL sp_interno_lanzar_error(v_codigo, v_texto);
    END;

    IF (p_grupo IS NULL) = (p_destinatario IS NULL) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Indica un grupo o un usuario (solo uno)';
    END IF;

    START TRANSACTION;

    -- Bloqueado para que no se edite ni se borre mientras se asigna
    SELECT MAX(id), MAX(fecha_programada), MAX(es_plantilla)
    INTO v_id, v_fecha, v_es_plantilla
    FROM entrenamientos
    WHERE id = p_entrenamiento_id AND creado_por = p_usuario
    FOR UPDATE;

    IF v_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El entrenamiento no existe o no es tuyo';
    END IF;

    IF v_es_plantilla THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Una plantilla no se puede asignar';
    END IF;

    -- Uno mismo sí puede anotarse un entrenamiento pasado
    IF v_fecha < CURDATE() AND IFNULL(p_destinatario <> p_usuario, TRUE) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'No se puede asignar a otros un entrenamiento de una fecha pasada';
    END IF;

    IF p_grupo IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM grupo_miembros
            WHERE nombre_grupo = p_grupo
              AND nombre_usuario = p_usuario
              AND rol IN ('ENTRENADOR', 'ADMINISTRADOR')
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'No tienes permiso sobre este grupo';
        END IF;

        INSERT INTO entrenamiento_grupos (entrenamiento_id, nombre_grupo)
        VALUES (p_entrenamiento_id, p_grupo);
    ELSE
        IF p_destinatario <> p_usuario AND NOT EXISTS (
            SELECT 1 FROM usuario_entrenadores
            WHERE nombre_deportista = p_destinatario
              AND nombre_entrenador = p_usuario
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Este usuario no te ha autorizado como entrenador';
        END IF;

        INSERT INTO entrenamiento_usuarios (entrenamiento_id, nombre_usuario)
        VALUES (p_entrenamiento_id, p_destinatario);
    END IF;

    COMMIT;
END$$

DELIMITER ;
