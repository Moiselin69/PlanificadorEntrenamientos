-- Instalación completa en un servidor sin la base "planificador".
-- Ejecutar con el cliente mysql desde esta carpeta:
--   mysql -u root -p < instalar.sql
-- Si las tablas ya existen se detiene con un error, sin borrar nada.

SET NAMES utf8mb4;

SOURCE crear_esquema.sql
SOURCE instalar_procedimientos.sql
