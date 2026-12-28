. ./comun.sh; preparar entrenos
usuarios coach ana admin
haz "UPDATE usuarios SET es_admin = TRUE WHERE nombre_usuario = 'admin'; CALL sp_admin_crear_ejercicio('admin','sentadilla')"
entrenador ana coach
j() { echo "CALL sp_crear_entrenamiento('coach','${2:-carrera}','2099-01-01','j',NULL,'$1',@x)"; }
s() { j "[{\"series\":[$1]}]" "$2"; }
S='"tipo_trabajo":"TIEMPO","valor_trabajo":60'

# Validación de los bloques
falla "sin bloques"      "CALL sp_crear_entrenamiento('coach','carrera','2099-01-01','j',NULL,NULL,@x)" "Debe haber al menos un bloque"
falla "json roto"        "$(j '[{')" "Los bloques no son un JSON válido"
falla "lista vacía"      "$(j '[]')" "Debe haber al menos un bloque"
falla "bloque no objeto" "$(j '[5]')" "Bloque 1: formato no válido"
falla "series no lista"  "$(j "[{\"series\":{$S}}]")" "Bloque 1: necesita al menos una serie"
falla "vueltas 0"        "$(j "[{\"vueltas\":0,\"series\":[{$S}]}]")" "Bloque 1: las vueltas deben ser un número entero positivo"
falla "vueltas enormes"  "$(j "[{\"vueltas\":99999999999,\"series\":[{$S}]}]")" "Bloque 1: las vueltas deben ser un número entero positivo"
falla "campo mal escrito en bloque" "$(j "[{\"vuetas\":2,\"series\":[{$S}]}]")" "Bloque 1: tiene campos desconocidos"
falla "campo mal escrito en serie"  "$(j "[{\"series\":[{$S}]},{\"series\":[{$S},{$S,\"catidad\":4}]}]")" "Bloque 2, serie 2: tiene campos desconocidos"
falla "medio metro"      "$(s '{"tipo_trabajo":"DISTANCIA","valor_trabajo":1.5}')" "Bloque 1, serie 1: el valor del trabajo debe ser un número entero positivo"
falla "negativo"         "$(s '{"tipo_trabajo":"DISTANCIA","valor_trabajo":-5}')" "Bloque 1, serie 1: el valor del trabajo debe ser un número entero positivo"
falla "sin valor"        "$(s '{"tipo_trabajo":"DISTANCIA"}')" "Bloque 1, serie 1: el valor del trabajo debe ser un número entero positivo"
falla "sin tipo"         "$(s '{"valor_trabajo":5}')" "Bloque 1, serie 1: el trabajo debe ser TIEMPO, DISTANCIA o REPETICIONES"
falla "tipo inventado"   "$(s '{"tipo_trabajo":"KM","valor_trabajo":5}')" "Bloque 1, serie 1: el trabajo debe ser TIEMPO, DISTANCIA o REPETICIONES"
falla "cantidad 0"       "$(s "{$S,\"cantidad\":0}")" "Bloque 1, serie 1: la cantidad debe ser un número entero positivo"
falla "descanso sin valor" "$(s "{$S,\"tipo_descanso\":\"TIEMPO\"}")" "Bloque 1, serie 1: el valor del descanso debe ser un número entero positivo"
falla "descanso sin tipo"  "$(s "{$S,\"valor_descanso\":30}")" "Bloque 1, serie 1: hay un valor de descanso sin su tipo"
falla "ejercicio desconocido" "$(s "{$S,\"ejercicio\":\"nada\"}")" "Bloque 1, serie 1: el ejercicio no existe en el catálogo"
falla "peso negativo"    "$(s "{$S,\"ejercicio\":\"sentadilla\",\"peso_kg\":-1}" gimnasio)" "Bloque 1, serie 1: el peso debe estar entre 0.01 y 9999.99 kg"
R="Alguna serie no cumple las reglas de la disciplina"
falla "gimnasio sin ejercicio" "$(s "{$S}" gimnasio)" "$R"
falla "peso en carrera"        "$(s "{$S,\"peso_kg\":10}")" "$R"
falla "repeticiones en carrera" "$(s '{"tipo_trabajo":"REPETICIONES","valor_trabajo":5}')" "$R"
falla "distancia en bici"      "$(s '{"tipo_trabajo":"DISTANCIA","valor_trabajo":5}' bici_estatica)" "$R"
falla "disciplina desconocida" "$(s "{$S}" ajedrez)" "La disciplina no existe"
falla "fecha imposible" "CALL sp_crear_entrenamiento('coach','carrera','2027-02-30','j',NULL,'$BLOQUES',@x)" "Alguna fecha no es válida"
falla "sin fecha"       "CALL sp_crear_entrenamiento('coach','carrera',NULL,'j',NULL,'$BLOQUES',@x)" "La fecha programada es obligatoria"
falla "título enorme"   "CALL sp_crear_entrenamiento('coach','carrera','2099-01-01',REPEAT('x',300),NULL,'$BLOQUES',@x)" "Algún texto es demasiado largo"
igual "nada a medias tras los errores" "SELECT COUNT(*) FROM entrenamientos" "0"

haz "CALL sp_crear_entrenamiento('coach','gimnasio','2099-01-01','gim',NULL,'[{\"nombre\":\"A\",\"vueltas\":2,\"series\":[{\"ejercicio\":\"sentadilla\",\"cantidad\":4,\"tipo_trabajo\":\"repeticiones\",\"valor_trabajo\":8,\"peso_kg\":62.5,\"tipo_descanso\":\"tiempo\",\"valor_descanso\":90,\"notas\":null}]}]',@x)"
igual "detalle con peso" "SET @i=$(id gim); CALL sp_ver_detalle_entrenamiento('coach',@i)" "$(sql "SELECT id,'2099-01-01',0,'gimnasio','gim',NULL,'coach',creado_en FROM entrenamientos");1|A|2|1|sentadilla|4|REPETICIONES|8|62.50|TIEMPO|90|NULL"
falla "cambiar solo la disciplina también se valida" "SET @i=$(id gim); CALL sp_editar_entrenamiento('coach',@i,'carrera',NULL,NULL,NULL,NULL)" "$R"

# Plantillas
falla "plantilla sin título" "CALL sp_crear_plantilla('coach','carrera',' ',NULL,'$BLOQUES',@x)" "La plantilla necesita un título"
haz   "CALL sp_crear_plantilla('coach','carrera','plan',NULL,'$BLOQUES',@x)"
falla "no puede perder el título" "SET @i=$(id plan); CALL sp_editar_entrenamiento('coach',@i,NULL,NULL,'  ',NULL,NULL)" "La plantilla necesita un título"
falla "no admite fecha"  "SET @i=$(id plan); CALL sp_editar_entrenamiento('coach',@i,NULL,'2099-01-01',NULL,NULL,NULL)" "Una plantilla no puede tener fecha"
falla "no se asigna"     "SET @i=$(id plan); CALL sp_asignar_entrenamiento('coach',@i,NULL,'ana')" "Una plantilla no se puede asignar"
haz   "SET @i=$(id plan); CALL sp_editar_entrenamiento('coach',@i,NULL,NULL,'plan2','n',NULL)"
haz   "SET @i=$(id plan2); CALL sp_crear_desde_plantilla('coach',@i,'2099-02-02','copia',NULL,NULL,@x); CALL sp_crear_desde_plantilla('coach',@i,'2099-02-03','variante',NULL,'[{\"series\":[{$S,\"cantidad\":3}]}]',@x)"
igual "copia y variante" "SELECT e.titulo,e.fecha_programada,e.notas,s.cantidad_series FROM entrenamientos e JOIN series s ON s.entrenamiento_id=e.id WHERE e.fecha_programada >= '2099-02-01' ORDER BY 1" "copia|2099-02-02|n|1;variante|2099-02-03|n|3"
falla "plantilla ajena" "SET @i=$(id plan2); CALL sp_crear_desde_plantilla('ana',@i,'2099-02-02',NULL,NULL,NULL,@x)" "La plantilla no existe o no es tuya"

# Asignar
falla "destinatario enorme" "SET @i=$(id gim); CALL sp_asignar_entrenamiento('coach',@i,NULL,REPEAT('x',400))" "Este usuario no te ha autorizado como entrenador"
falla "grupo ajeno"         "SET @i=$(id gim); CALL sp_asignar_entrenamiento('coach',@i,'Nada',NULL)" "No tienes permiso sobre este grupo"
haz   "SET @i=$(id gim); CALL sp_asignar_entrenamiento('coach',@i,NULL,'ana')"
falla "repetida"            "SET @i=$(id gim); CALL sp_asignar_entrenamiento('coach',@i,NULL,'ana')" "El entrenamiento ya estaba asignado"
haz   "SET @i=$(id gim); CALL sp_desasignar_entrenamiento('coach',@i,NULL,'ana')"
falla "ya no existe"        "SET @i=$(id gim); CALL sp_desasignar_entrenamiento('coach',@i,NULL,'ana')" "Esa asignación no existe"
falla "rango al revés"      "CALL sp_ver_entrenamientos_creados('coach','2099-01-02','2099-01-01')" "Rango de fechas no válido"
falla "fecha de consulta imposible" "CALL sp_ver_entrenamientos_asignados('ana','2099-13-01','2099-01-01')" "Alguna fecha no es válida"

# Listas largas: antes se cortaban a 1024 caracteres
haz "SET SESSION cte_max_recursion_depth=2000; INSERT INTO usuarios (nombre_usuario,email_usuario,hash_passwd,salt) WITH RECURSIVE n AS (SELECT 1 i UNION ALL SELECT i+1 FROM n WHERE i<100) SELECT CONCAT('deportista_de_nombre_',i),CONCAT(i,'@y.es'),'x','x' FROM n; INSERT INTO entrenamiento_usuarios SELECT $(id gim), nombre_usuario FROM usuarios WHERE nombre_usuario LIKE 'deportista%'"
lista=$($MYSQL -N -B $DB -e "CALL sp_ver_entrenamientos_creados('coach','2099-01-01','2099-01-01')" 2>/dev/null | cut -f7)
igual "salen los 100 asignados" "SELECT JSON_LENGTH('$lista')" "100"
terminar
