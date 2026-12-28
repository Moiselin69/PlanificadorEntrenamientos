-- Cuenta de la aplicación y sus permisos. Lo ejecuta instalar_procedimientos.sql;
-- también se puede lanzar solo, con los procedimientos ya creados.
--
-- La primera vez crea la cuenta con una contraseña aleatoria y la MUESTRA en
-- pantalla: guárdala en la configuración de la aplicación. Las siguientes veces
-- la contraseña no cambia. Para poner otra:
--   ALTER USER 'planificador_app'@'localhost' IDENTIFIED BY 'la-nueva';
--
-- Si la aplicación está en otra máquina, cambia 'localhost' en todo el archivo.

USE planificador;

CREATE USER IF NOT EXISTS 'planificador_app'@'localhost' IDENTIFIED BY RANDOM PASSWORD;

-- Se parte de cero para retirar cualquier permiso dado de más
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'planificador_app'@'localhost';

-- Uno a uno, nunca "ON planificador.*": eso incluiría los sp_interno_*
GRANT EXECUTE ON PROCEDURE sp_registrar_usuario                  TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_login_usuario                      TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_cambiar_passwd                     TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_crear_grupo                        TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_cambiar_rol                        TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_eliminar_miembro_grupo             TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_borrar_grupo                       TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_eliminar_entrenador                TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_enviar_peticion_grupo              TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_responder_peticion_grupo           TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_enviar_peticion_entrenador         TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_responder_peticion_entrenador      TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_listar_peticiones                  TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_listar_peticiones_enviadas         TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_crear_entrenamiento                TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_crear_plantilla                    TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_ver_mis_plantillas                 TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_crear_desde_plantilla              TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_eliminar_entrenamiento             TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_editar_entrenamiento               TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_asignar_entrenamiento              TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_desasignar_entrenamiento           TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_ver_entrenamientos_asignados       TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_ver_entrenamientos_creados         TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_ver_detalle_entrenamiento          TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_registrar_entrenamiento_realizado  TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_ver_registros_entrenamiento        TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_ver_mis_grupos                     TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_ver_mis_entrenadores_deportistas   TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_listar_disciplinas                 TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_listar_ejercicios                  TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_admin_eliminar_usuario             TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_admin_cambiar_passwd               TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_admin_crear_ejercicio              TO 'planificador_app'@'localhost';
GRANT EXECUTE ON PROCEDURE sp_admin_crear_disciplina             TO 'planificador_app'@'localhost';
