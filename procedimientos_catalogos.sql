USE planificador;

DROP PROCEDURE IF EXISTS sp_listar_disciplinas;
DROP PROCEDURE IF EXISTS sp_listar_ejercicios;

DELIMITER $$

CREATE PROCEDURE sp_listar_disciplinas()
BEGIN
    SELECT nombre, permite_distancia, permite_repeticiones, requiere_ejercicio, permite_peso
    FROM disciplinas
    ORDER BY nombre;
END$$

CREATE PROCEDURE sp_listar_ejercicios()
BEGIN
    SELECT nombre
    FROM ejercicios
    ORDER BY nombre;
END$$

DELIMITER ;
