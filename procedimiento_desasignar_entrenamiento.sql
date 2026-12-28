USE planificador;

DROP PROCEDURE IF EXISTS sp_desasignar_entrenamiento;

DELIMITER $$

CREATE PROCEDURE sp_desasignar_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- quien desasigna (sesión iniciada)
    IN p_entrenamiento_id INT,
    IN p_grupo            VARCHAR(32),  -- NULL si se quita a una persona
    IN p_destinatario     VARCHAR(32)   -- NULL si se quita a un grupo
)
BEGIN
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

    IF p_grupo IS NOT NULL THEN
        DELETE FROM entrenamiento_grupos
        WHERE entrenamiento_id = p_entrenamiento_id AND nombre_grupo = p_grupo;
    ELSE
        DELETE FROM entrenamiento_usuarios
        WHERE entrenamiento_id = p_entrenamiento_id AND nombre_usuario = p_destinatario;
    END IF;

    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Esa asignación no existe';
    END IF;
END$$

DELIMITER ;
