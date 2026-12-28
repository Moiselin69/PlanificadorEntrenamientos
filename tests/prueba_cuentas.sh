. ./comun.sh; preparar cuentas
usuarios ana luis admin
haz "UPDATE usuarios SET es_admin = TRUE WHERE nombre_usuario = 'admin'"

falla "email repetido"    "CALL sp_registrar_usuario('otro','ANA@x.es',NULL,NULL,NULL,'password1')" "El email ya está registrado"
falla "usuario repetido"  "CALL sp_registrar_usuario('ANA','z@x.es',NULL,NULL,NULL,'password1')" "El nombre de usuario ya existe"
falla "nombre enorme"     "CALL sp_registrar_usuario('otro','z@x.es',REPEAT('x',400),NULL,NULL,'password1')" "Algún texto es demasiado largo"
falla "usuario enorme"    "CALL sp_registrar_usuario(REPEAT('x',400),'z@x.es',NULL,NULL,NULL,'password1')" "Usuario no válido: 3-32 caracteres (letras, números, _ . -)"
falla "contraseña corta"  "CALL sp_registrar_usuario('otro','z@x.es',NULL,NULL,NULL,'corta')" "La contraseña debe tener entre 8 y 128 caracteres"

igual "login por usuario" "CALL sp_login_usuario('ANA','password1')" "$(sql "SELECT nombre_usuario,email_usuario,nombre_real,primer_apellido,segundo_apellido,creado_en,es_admin FROM usuarios WHERE nombre_usuario='ana'")"
igual "login por email"   "CALL sp_login_usuario('ana@x.es','password1')" "$(sql "CALL sp_login_usuario('ana','password1')")"
falla "usuario inexistente" "CALL sp_login_usuario('nadie','password1')" "Usuario o contraseña incorrectos"

for i in 1 2 3; do falla "fallo $i" "CALL sp_login_usuario('ana','mal')" "Usuario o contraseña incorrectos"; done
igual "cuenta los fallos" "SELECT intentos_fallidos FROM usuarios WHERE nombre_usuario='ana'" "3"
haz "CALL sp_login_usuario('ana','password1')"
igual "un acierto pone el contador a cero" "SELECT intentos_fallidos FROM usuarios WHERE nombre_usuario='ana'" "0"
falla "cuenta aunque la app deshaga la transacción" "SET autocommit=0; CALL sp_login_usuario('ana',NULL)" "Usuario o contraseña incorrectos"
igual "... el fallo quedó guardado" "SELECT intentos_fallidos FROM usuarios WHERE nombre_usuario='ana'" "1"
# Los 9 restantes, a la vez: el límite debe aguantar la concurrencia
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do sql "CALL sp_login_usuario('ana','mal')" >/dev/null & done; wait
igual "no pasa de 10" "SELECT intentos_fallidos FROM usuarios WHERE nombre_usuario='ana'" "10"
falla "bloqueado aun con la contraseña buena" "CALL sp_login_usuario('ana','password1')" "Demasiados intentos fallidos hoy. Vuelve a intentarlo mañana"
haz "CALL sp_login_usuario('luis','password1')"
haz "SET TIMESTAMP = UNIX_TIMESTAMP(CURDATE() + INTERVAL 1 DAY) + 60; CALL sp_login_usuario('ana','password1')"
igual "al día siguiente se desbloquea" "SELECT intentos_fallidos FROM usuarios WHERE nombre_usuario='ana'" "0"
haz "UPDATE usuarios SET intentos_fallidos=10, ultimo_fallo=CURDATE() WHERE nombre_usuario='ana'; CALL sp_admin_cambiar_passwd('admin','ana','password9'); CALL sp_login_usuario('ana','password9')"

haz   "CALL sp_cambiar_passwd('luis','password1','password2'); CALL sp_login_usuario('luis','password2')"
falla "contraseña actual incorrecta" "CALL sp_cambiar_passwd('luis','password1','password3')" "La contraseña actual no es correcta"

falla "no admin"            "CALL sp_admin_crear_ejercicio('luis','sentadilla')" "Acción reservada a administradores"
haz   "CALL sp_admin_crear_ejercicio('admin','sentadilla'); CALL sp_admin_crear_disciplina('admin','remo',TRUE,FALSE,FALSE,FALSE)"
falla "ejercicio repetido"  "CALL sp_admin_crear_ejercicio('admin','Sentadilla')" "Ese ejercicio ya existe"
falla "ejercicio enorme"    "CALL sp_admin_crear_ejercicio('admin',REPEAT('x',300))" "Algún texto es demasiado largo"
falla "disciplina incompleta" "CALL sp_admin_crear_disciplina('admin','yoga',TRUE,FALSE,FALSE,NULL)" "Indica las cuatro opciones de la disciplina"
igual "listar ejercicios"   "CALL sp_listar_ejercicios()" "sentadilla"
igual "listar disciplinas"  "CALL sp_listar_disciplinas()" "bici_estatica|0|0|0|0;carrera|1|0|0|0;gimnasio|0|1|1|1;natacion|1|0|0|0;piraguismo|1|0|0|0;remo|1|0|0|0"
terminar
