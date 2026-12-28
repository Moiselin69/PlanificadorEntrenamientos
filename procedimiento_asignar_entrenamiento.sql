USE planificador;

DROP PROCEDURE IF EXISTS sp_asignar_entrenamiento;

DELIMITER $$

CREATE PROCEDURE sp_asignar_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- quien asigna (sesión iniciada)
    IN p_entrenamiento_id INT,
    IN p_grupo            VARCHAR(32),  -- NULL si se asigna a una persona
    IN p_destinatario     VARCHAR(32)   -- NULL si se asigna a un grupo
)
BEGIN
    DECLARE EXIT HANDLER FOR 1062
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El entrenamiento ya estaba asignado';

    IF (p_grupo IS NULL) = (p_destinatario IS NULL) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Indica un grupo o un usuario (solo uno)';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM entrenamientos
        WHERE id = p_entrenamiento_id AND creado_por = p_usuario
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El entrenamiento no existe o no es tuyo';
    END IF;

    IF EXISTS (SELECT 1 FROM entrenamientos
               WHERE id = p_entrenamiento_id AND es_plantilla) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Una plantilla no se puede asignar';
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
END$$

DELIMITER ;
