"""
Seed completo con un usuario por cada rol.
Ejecutar: python seed_direct.py
"""
import psycopg2
from passlib.context import CryptContext

_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

CONN = dict(
    dbname="ladrilleras",
    user="postgres",
    password="sorel",
    host="localhost",
    port=5432,
)

ROLES = [
    ("Administrador Global", "Acceso total al sistema"),
    ("Propietario", "Acceso a las empresas que posee"),
    ("Jefe de Planta", "Acceso a produccion e inventario"),
    ("Cajero", "Acceso a modulo de ventas y caja"),
]

USUARIOS = [
    # (email, nombre_completo, password, nombre_rol)
    ("admin@ladrillera.com",        "Administrador del Sistema", "admin123",   "Administrador Global"),
    ("propietario@ladrillera.com",  "Carlos Mendoza (Propietario)", "propiet123", "Propietario"),
    ("jefeplanta@ladrillera.com",   "Luis Quispe (Jefe Planta)",  "planta123",  "Jefe de Planta"),
    ("cajero@ladrillera.com",       "Maria Torres (Cajero)",       "cajero123",  "Cajero"),
]

def seed():
    conn = psycopg2.connect(**CONN)
    conn.autocommit = False
    cur = conn.cursor()

    try:
        # 1. Roles
        cur.execute("SELECT COUNT(*) FROM roles")
        if cur.fetchone()[0] == 0:
            cur.executemany(
                "INSERT INTO roles (nombre, descripcion) VALUES (%s, %s)",
                ROLES
            )
            print("Roles insertados.")
        else:
            print("Roles ya existen, omitiendo.")

        # 2. Empresa
        cur.execute("SELECT COUNT(*) FROM empresas")
        if cur.fetchone()[0] == 0:
            cur.execute(
                "INSERT INTO empresas (nombre, nit, activo) VALUES (%s, %s, TRUE)",
                ("Ladrillera Demo", "123456789")
            )
            print("Empresa Demo insertada.")
        
        cur.execute("SELECT id FROM empresas LIMIT 1")
        empresa_id = cur.fetchone()[0]

        # 3. Hornos
        cur.execute("SELECT COUNT(*) FROM hornos")
        if cur.fetchone()[0] == 0:
            cur.executemany(
                "INSERT INTO hornos (nombre, empresa_id, capacidad_estimada, activo) VALUES (%s, %s, %s, TRUE)",
                [("Horno 1", empresa_id, 10000), ("Horno 2", empresa_id, 8000)]
            )
            print("Hornos insertados.")

        # 4. Usuarios por rol
        for email, nombre, password, rol_nombre in USUARIOS:
            cur.execute("SELECT id FROM roles WHERE nombre = %s", (rol_nombre,))
            rol_id = cur.fetchone()[0]
            pw_hash = _ctx.hash(password)
            
            cur.execute("SELECT id FROM usuarios WHERE email = %s", (email,))
            existing_user = cur.fetchone()
            
            if not existing_user:
                cur.execute(
                    "INSERT INTO usuarios (email, hashed_password, nombre_completo, activo, empresa_id, rol_id) VALUES (%s, %s, %s, TRUE, %s, %s)",
                    (email, pw_hash, nombre, empresa_id, rol_id)
                )
                print(f"  Usuario creado: {email} / {password}")
            else:
                cur.execute(
                    "UPDATE usuarios SET hashed_password = %s, nombre_completo = %s, rol_id = %s WHERE email = %s",
                    (pw_hash, nombre, rol_id, email)
                )
                print(f"  Usuario actualizado: {email} / {password}")

        conn.commit()
        print("\nSeed completado. Ver USUARIOS_PRUEBA.md para credenciales.")

    except Exception as e:
        conn.rollback()
        import traceback
        with open("seed_error.txt", "w", encoding="utf-8") as f:
            f.write(traceback.format_exc())
        print(f"ERROR: {e} (ver seed_error.txt)")
    finally:
        cur.close()
        conn.close()

if __name__ == "__main__":
    seed()
