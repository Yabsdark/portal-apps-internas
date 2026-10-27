"""Procesa PDFs de nómina y deja un zip con el Excel y los PDF marcados."""

import sys
import zipfile
from pathlib import Path

from model.extraertabla import procesar_batch


def main() -> int:
    entrada = Path(sys.argv[1])
    salida = Path(sys.argv[2])
    opcion = int(sys.argv[3])
    uma = float(sys.argv[4])
    zip_path = Path(sys.argv[5])
    codigo = procesar_batch(
        input_dir=entrada,
        recursive=False,
        opcion=opcion,
        indice=1,
        output_root=salida,
        mostrar_orden=False,
        uma_param=uma,
    )
    if codigo not in (0, None):
        return int(codigo)
    archivos = [path for path in salida.rglob("*") if path.is_file()]
    if not archivos:
        print("No se generó ningún archivo.", file=sys.stderr)
        return 3
    zip_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for path in archivos:
            archive.write(path, path.relative_to(salida).as_posix())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
