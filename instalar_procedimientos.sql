-- Crea o actualiza todos los procedimientos y vuelve a dar los permisos.
-- No toca los datos, así que se puede ejecutar las veces que haga falta.
-- Ejecutar con el cliente mysql desde esta carpeta:
--   mysql -u root -p < instalar_procedimientos.sql

SET NAMES utf8mb4;
-- Cada procedimiento guarda este modo: sin él, MySQL recortaría datos sin avisar
SET SESSION sql_mode = CONCAT_WS(',', @@sql_mode, 'STRICT_TRANS_TABLES', 'NO_ZERO_DATE', 'NO_ZERO_IN_DATE');

SOURCE procedimientos_internos.sql
SOURCE procedimiento_registrar.sql
SOURCE procedimiento_loggin.sql
SOURCE procedimiento_cambiar_contra.sql
SOURCE procedmiento_crear_grupo.sql
SOURCE procedimiento_cambiar_rol.sql
SOURCE procedimientos_eliminaciones.sql
SOURCE peticiones.sql
SOURCE procedimientos_peticiones_enviadas.sql
SOURCE procedimiento_crear_entrenamientos.sql
SOURCE procedimientos_plantillas.sql
SOURCE procedimientos_actualizar_entrenes.sql
SOURCE procedimiento_asignar_entrenamiento.sql
SOURCE procedimiento_desasignar_entrenamiento.sql
SOURCE procedimiento_consultar_entrenamientos.sql
SOURCE procedimiento_ver_entrenamientos_creados.sql
SOURCE procedimiento_ver_detalle_entrenamiento.sql
SOURCE procedimientos_registro_entrenamientos.sql
SOURCE procedimiento_ver_mis_grupos.sql
SOURCE procedimiento_ver_mis_entrenadores_deportistas.sql
SOURCE procedimientos_catalogos.sql
SOURCE procedimientos_administrador.sql

-- Siempre al final: recrear un procedimiento borra sus permisos
SOURCE permisos.sql
