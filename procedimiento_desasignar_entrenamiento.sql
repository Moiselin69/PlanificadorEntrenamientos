USE planificador;

DROP PROCEDURE IF EXISTS sp_desasignar_entrenamiento;

DELIMITER $$

CREATE PROCEDURE sp_desasignar_entrenamiento(
    IN p_usuario          VARCHAR(32),  -- quien desasigna (sesión iniciada)
    IN p_entrenamiento_id INT,
    IN p_grupo            TEXT,         -- NULL si se quita a una persona
    IN p_destinatario     TEXT          -- NULL si se quita a un grupo
)
BEGIN
    DECLARE v_borradas INT;
    DECLARE v_codigo INT;
    DECLARE v_texto  TEXT;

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

    CALL sp_interno_validar_modificable(p_usuario, p_entrenamiento_id);

    IF p_grupo IS NOT NULL THEN
        DELETE FROM entrenamiento_grupos
        WHERE entrenamiento_id = p_entrenamiento_id AND nombre_grupo = p_grupo;
    ELSE
        DELETE FROM entrenamiento_usuarios
        WHERE entrenamiento_id = p_entrenamiento_id AND nombre_usuario = p_destinatario;
    END IF;

    SET v_borradas = ROW_COUNT();

    IF v_borradas = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Esa asignación no existe';
    END IF;

    COMMIT;
END$$

DELIMITER ;
