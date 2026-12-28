#!/usr/bin/env bash
# Ejecuta todas las pruebas, cada bloque en paralelo y en su propia base.
#   MYSQL="mysql -u root -pCLAVE" tests/ejecutar.sh
# Usa bases y cuentas "plantest_*", que borra al terminar. No toca "planificador".
cd "$(dirname "$0")" || exit 1
salida=$(mktemp -d); trap 'rm -rf "$salida"' EXIT
declare -A pid
for f in prueba_*.sh; do bash "$f" > "$salida/$f" 2>&1 & pid[$f]=$!; done
estado=0
for f in prueba_*.sh; do
    wait "${pid[$f]}" || estado=1
    echo "== $f"; cat "$salida/$f"
done
[ $estado = 0 ] && echo "TODO CORRECTO" || echo "HAY FALLOS"
exit $estado
