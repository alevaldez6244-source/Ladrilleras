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

NUEVOS_USUARIOS = [
    ("nuevo_admin@ladrillera.com",      "Nuevo Administrador", "admin1234",   "Administrador Global"),
    ("nuevo_propietario@ladrillera.com",  "Nuevo Propietario", "propiet1234", "Propietario"),
    ("nuevo_jefeplanta@ladrillera.com",   "Nuevo Jefe Planta",  "planta1234",  "Jefe de Planta"),
    ("nuevo_cajero@ladrillera.com",       "Nuevo Cajero",       "cajero1234",  "Cajero"),
]

def reiniciar_usuarios():
    conn = psycopg2.connect(**CONN)
    cur = conn.cursor()

    try:
        cur.execute("SELECT id FROM empresas LIMIT 1")
        row_empresa = cur.fetchone()
        if not row_empresa:
            print("❌ Error: No hay empresas.")
            return
        empresa_id = row_empresa[0]

        # --- SOLUCIÓN AL ERROR DE LLAVE FORÁNEA ---
        print("🧹 Limpiando registros dependientes y usuarios...")
        # TRUNCATE con CASCADE borra los usuarios y todo lo que dependa de ellos
        # ¡OJO! Esto borrará los datos en 'lotes_produccion' asociados.
        cur.execute("TRUNCATE TABLE usuarios RESTART IDENTITY CASCADE;")
        
        for email, nombre, password, rol_nombre in NUEVOS_USUARIOS:
            cur.execute("SELECT id FROM roles WHERE nombre = %s", (rol_nombre,))
            row_rol = cur.fetchone()
            
            if row_rol:
                rol_id = row_rol[0]
                pw_hash = _ctx.hash(password)
                
                cur.execute(
                    "INSERT INTO usuarios (email, hashed_password, nombre_completo, activo, empresa_id, rol_id) VALUES (%s, %s, %s, TRUE, %s, %s)",
                    (email, pw_hash, nombre, empresa_id, rol_id)
                )
                print(f"✅ Creado: {nombre}")
            else:
                print(f"⚠️ Rol '{rol_nombre}' no encontrado.")

        conn.commit()
        print("\n✨ Base de usuarios reiniciada correctamente.")

    except Exception as e:
        conn.rollback()
        print(f"💥 Error: {e}")
    finally:
        cur.close()
        conn.close()

if __name__ == "__main__":
    reiniciar_usuarios()