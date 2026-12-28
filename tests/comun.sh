# Funciones comunes. Cada prueba_*.sh hace: . ./comun.sh; preparar <nombre>; ...; terminar
MYSQL=${MYSQL:-mysql -u root}
BIEN=0; MAL=0

preparar() {
    DB=plantest_$1
    TMP=$(mktemp -d); trap limpiar EXIT
    limpiar_base
    # Copia de los scripts con otra base y otra cuenta, instalada con el instalador real
    for f in ../*.sql; do
        sed -e "s/\bplanificador_app\b/${DB}_app/g" -e "s/\bplanificador\b/$DB/g" "$f" > "$TMP/$(basename "$f")"
    done
    if ! (cd "$TMP" && $MYSQL < instalar.sql > instalar.log 2>&1); then
        echo "NO SE PUDO INSTALAR:"; cat "$TMP/instalar.log"; exit 1
    fi
}
limpiar_base() { $MYSQL -e "DROP DATABASE IF EXISTS $DB; DROP USER IF EXISTS '${DB}_app'@'localhost'" 2>/dev/null; }
limpiar() { limpiar_base; rm -rf "$TMP"; }

sql() { $MYSQL --default-character-set=utf8mb4 -N -B "$DB" -e "$1" 2>&1 | grep -v 'Using a password' | tr '\t\n' '|;' | sed 's/;$//'; }
ok()  { BIEN=$((BIEN+1)); }
ko()  { MAL=$((MAL+1)); printf 'FALLO: %s\n   esperado: %s\n   obtenido: %s\n' "$1" "$2" "$3"; }

# haz SQL: preparación que no debe dar error
haz()   { local r; r=$(sql "$1"); case $r in *ERROR*) ko "preparación: $1" "sin error" "$r";; esac; }
# igual DESCRIPCIÓN SQL RESULTADO (columnas con |, filas con ;)
igual() { local r; r=$(sql "$2"); [ "$r" = "$3" ] && ok || ko "$1" "$3" "$r"; }
# falla DESCRIPCIÓN SQL MENSAJE: debe dar SQLSTATE 45000 con ese mensaje exacto
falla() { local r; r=$(sql "$2"); case $r in *"ERROR 1644 (45000) at line 1: $3") ok;; *) ko "$1" "$3" "$r";; esac; }
terminar() { echo "$BIEN bien, $MAL mal"; [ $MAL = 0 ]; }

usuarios() { local u; for u in "$@"; do haz "CALL sp_registrar_usuario('$u','$u@x.es',NULL,NULL,NULL,'password1')"; done; }
unir() { haz "CALL sp_enviar_peticion_grupo('$1','$2','$3','$4'); CALL sp_responder_peticion_grupo('$3','$2','$3',TRUE)"; }   # admin grupo usuario rol
entrenador() { haz "CALL sp_enviar_peticion_entrenador('$1','$1','$2'); CALL sp_responder_peticion_entrenador('$2','$1','$2',TRUE)"; } # deportista entrenador

BLOQUES='[{"series":[{"tipo_trabajo":"tiempo","valor_trabajo":60}]}]'
FUTURO="CURDATE() + INTERVAL 10 DAY"
# crear USUARIO TITULO: entrenamiento futuro
crear() { haz "CALL sp_crear_entrenamiento('$1','carrera',$FUTURO,'$2',NULL,'$BLOQUES',@x)"; }
# envejecer TITULO DIAS: simula que pasa el tiempo
envejecer() { haz "UPDATE entrenamientos SET fecha_programada = CURDATE() - INTERVAL $2 DAY WHERE titulo = '$1'"; }
id() { echo "(SELECT id FROM entrenamientos WHERE titulo = '$1')"; }
# titulos asignados a USUARIO, a partir de las mismas tablas que usa la app
asignados() { $MYSQL -N -B "$DB" -e "CALL sp_ver_entrenamientos_asignados('$1','2000-01-01','2100-01-01')" 2>/dev/null | cut -f4 | paste -sd,; }
tiene() { local r; r=$(asignados "$2"); [ "$r" = "$3" ] && ok || ko "$1" "$3" "$r"; }
