import os
import sys
from dotenv import load_dotenv

# Asegurar que el path incluya el directorio actual
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.db.database import SessionLocal, engine
from app.db.models import Empresa, Rol, Usuario, Base
from app.core.security import get_password_hash
from sqlalchemy import text

def poblar_bd():
    load_dotenv()
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        print("🧹 Limpiando usuarios, roles y empresas antiguas...")
        db.execute(text("TRUNCATE TABLE usuarios CASCADE;"))
        db.execute(text("TRUNCATE TABLE roles CASCADE;"))
        db.execute(text("TRUNCATE TABLE empresas CASCADE;"))
        db.commit()

        print("🏢 Creando Empresa de prueba...")
        empresa = Empresa(nombre="Ladrillera Demo", nit="123456789")
        db.add(empresa)
        db.commit()
        db.refresh(empresa)

        roles_data = [
            ("Administrador Global", "Acceso total al sistema"),
            ("Propietario", "Dueño de la ladrillera, acceso a reportes"),
            ("Jefe de Planta", "Administra producción e inventario"),
            ("Cajero", "Administra ventas y caja")
        ]

        print("🎭 Creando Roles...")
        roles_dict = {}
        for nombre, desc in roles_data:
            rol = Rol(nombre=nombre, descripcion=desc)
            db.add(rol)
            db.commit()
            db.refresh(rol)
            roles_dict[nombre] = rol.id

        usuarios_data = [
            ("admin@ladrillera.com", "admin123", "Admin Demo", "Administrador Global"),
            ("propietario@ladrillera.com", "propiet123", "Propietario Demo", "Propietario"),
            ("planta@ladrillera.com", "planta123", "Jefe Planta Demo", "Jefe de Planta"),
            ("cajero@ladrillera.com", "cajero123", "Cajero Demo", "Cajero")
        ]

        print("👤 Creando Usuarios de prueba...")
        for email, pwd, nombre_completo, nombre_rol in usuarios_data:
            hashed = get_password_hash(pwd)
            usuario = Usuario(
                email=email,
                hashed_password=hashed,
                nombre_completo=nombre_completo,
                empresa_id=empresa.id,
                rol_id=roles_dict[nombre_rol]
            )
            db.add(usuario)
        
        db.commit()
        print("✨ ¡Listo! Usuarios de prueba creados exitosamente.")

    except Exception as e:
        db.rollback()
        print(f"💥 Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    poblar_bd()
