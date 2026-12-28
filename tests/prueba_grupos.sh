. ./comun.sh; preparar grupos
usuarios jefa luis ana eva pep admin
haz "UPDATE usuarios SET es_admin = TRUE WHERE nombre_usuario = 'admin'; CALL sp_crear_grupo('jefa','Club',NULL)"
rol() { echo "SELECT rol FROM grupo_miembros WHERE nombre_grupo='Club' AND nombre_usuario='$1'"; }
falla "grupo repetido"  "CALL sp_crear_grupo('ana','club',NULL)" "Ya existe un grupo con ese nombre"
falla "descripción enorme" "CALL sp_crear_grupo('ana','Otro',REPEAT('x',300))" "Algún texto es demasiado largo"
falla "rol inventado"   "CALL sp_enviar_peticion_grupo('jefa','Club','ana','JEFE')" "Rol no válido"
falla "invita un ajeno" "CALL sp_enviar_peticion_grupo('ana','Club','eva',NULL)" "Solo un administrador puede invitar"
unir jefa Club luis ADMINISTRADOR

# Las invitaciones son del grupo
haz   "CALL sp_enviar_peticion_grupo('luis','Club','eva','entrenador')"
igual "otra administradora ve la invitación" "CALL sp_listar_peticiones_enviadas('jefa')" "Club|eva|INVITACION|luis|ENTRENADOR|$(sql 'SELECT creada_en FROM peticiones_grupo')"
falla "un administrador no acepta por el invitado" "CALL sp_responder_peticion_grupo('jefa','Club','eva',TRUE)" "La debe aceptar el usuario invitado"
falla "un ajeno no responde" "CALL sp_responder_peticion_grupo('pep','Club','eva',FALSE)" "No puedes responder a esta petición"
haz   "CALL sp_cambiar_rol('jefa','Club','luis','DEPORTISTA')"
falla "quien ya no administra no la cancela" "CALL sp_responder_peticion_grupo('luis','Club','eva',FALSE)" "No puedes responder a esta petición"
haz   "CALL sp_responder_peticion_grupo('eva','Club','eva',TRUE)"
igual "vale aunque quien invitó ya no administre" "$(rol eva)" "ENTRENADOR"
haz   "CALL sp_cambiar_rol('jefa','Club','eva','ADMINISTRADOR'); CALL sp_enviar_peticion_grupo('jefa','Club','pep',NULL); CALL sp_responder_peticion_grupo('eva','Club','pep',FALSE)"
igual "cualquier administrador la cancela" "SELECT COUNT(*) FROM peticiones_grupo" "0"
haz   "CALL sp_enviar_peticion_grupo('ana','Club','ana','ADMINISTRADOR')"
falla "nadie acepta su propia solicitud" "CALL sp_responder_peticion_grupo('ana','Club','ana',TRUE)" "La debe aceptar un administrador"
haz   "CALL sp_responder_peticion_grupo('eva','Club','ana',TRUE)"
igual "cualquier administrador acepta, siempre como deportista" "$(rol ana)" "DEPORTISTA"
haz   "CALL sp_enviar_peticion_grupo('pep','Club','pep',NULL); CALL sp_responder_peticion_grupo('pep','Club','pep',FALSE)"
igual "el solicitante cancela" "SELECT COUNT(*) FROM peticiones_grupo" "0"

# Roles
falla "degradado no se asciende" "CALL sp_cambiar_rol('luis','Club','luis','ADMINISTRADOR')" "Solo un administrador puede cambiar roles"
falla "no se rebaja a la creadora" "CALL sp_cambiar_rol('eva','Club','jefa','DEPORTISTA')" "No se puede rebajar el rol del creador del grupo"
falla "no se expulsa a la creadora" "CALL sp_eliminar_miembro_grupo('eva','Club','jefa')" "No se puede expulsar al creador del grupo"
haz   "CALL sp_cambiar_rol('jefa','Club','jefa','ENTRENADOR')"
falla "la creadora degradada tampoco se asciende" "CALL sp_cambiar_rol('jefa','Club','jefa','ADMINISTRADOR')" "Solo un administrador puede cambiar roles"
haz   "CALL sp_cambiar_rol('eva','Club','jefa','ADMINISTRADOR')"
igual "otra administradora se lo devuelve" "$(rol jefa)" "ADMINISTRADOR"
haz   "CALL sp_cambiar_rol('eva','Club','eva','DEPORTISTA')"
falla "último administrador" "CALL sp_cambiar_rol('jefa','Club','jefa','DEPORTISTA')" "Nombra antes otro administrador"

# Salidas
falla "solo la creadora borra el grupo" "CALL sp_borrar_grupo('eva','Club')" "Solo el creador puede borrar el grupo"
haz   "UPDATE grupo_miembros SET fecha_alta = '2020-01-01' WHERE nombre_usuario = 'luis'; CALL sp_eliminar_miembro_grupo('jefa','Club','jefa')"
igual "asciende el más antiguo" "SELECT nombre_usuario FROM grupo_miembros WHERE rol='ADMINISTRADOR'" "luis"
igual "la creadora pierde la protección" "SELECT creado_por IS NULL FROM grupos" "1"
haz   "CALL sp_enviar_peticion_grupo('luis','Club','pep',NULL); CALL sp_admin_eliminar_usuario('admin','luis')"
igual "al borrar la cuenta también hay sucesor" "SELECT COUNT(*) FROM grupo_miembros WHERE rol='ADMINISTRADOR'" "1"
igual "la invitación sobrevive a quien la envió" "SELECT nombre_usuario, enviada_por FROM peticiones_grupo" "pep|NULL"
haz   "CALL sp_responder_peticion_grupo('pep','Club','pep',FALSE); CALL sp_eliminar_miembro_grupo('eva','Club','eva'); CALL sp_eliminar_miembro_grupo('ana','Club','ana')"
igual "sin miembros se borra el grupo" "SELECT COUNT(*) FROM grupos" "0"

# Entrenadores
haz   "CALL sp_enviar_peticion_entrenador('ana','ana','eva')"
falla "no acepta quien la envía" "CALL sp_responder_peticion_entrenador('ana','ana','eva',TRUE)" "La debe aceptar la otra persona"
falla "petición repetida" "CALL sp_enviar_peticion_entrenador('eva','ana','eva')" "Ya hay una petición pendiente"
haz   "CALL sp_responder_peticion_entrenador('ana','ana','eva',FALSE)"
igual "quien la envía la cancela" "SELECT COUNT(*) FROM peticiones_entrenador" "0"
terminar
