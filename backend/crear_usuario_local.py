import os
import sys
import argparse
from sqlalchemy.orm import Session
from dotenv import load_dotenv

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app.db.database import SessionLocal
from app.db.models import Usuario, Rol, Empresa, Fabrica, Oficina
from app.core.security import get_password_hash

load_dotenv()

def create_user():
    print("========================================")
    print("CREACIÓN RÁPIDA DE USUARIOS LOCALES")
    print("========================================")
    
    db: Session = SessionLocal()
    try:
        email = input("Email del usuario: ")
        # Validar si existe
        if db.query(Usuario).filter(Usuario.email == email).first():
            print("❌ Error: Ya existe un usuario con este email.")
            return

        nombre = input("Nombre completo: ")
        pwd = input("Contraseña: ")
        
        # Seleccionar Rol
        roles = db.query(Rol).all()
        print("\n--- ROLES DISPONIBLES ---")
        for r in roles:
            print(f" {r.id}. {r.nombre}")
        rol_id = int(input("Ingresa el ID del Rol: "))
        
        # Seleccionar Empresa (Por defecto Ladrillera Demo que es la 1)
        empresas = db.query(Empresa).all()
        print("\n--- EMPRESAS DISPONIBLES ---")
        for e in empresas:
            print(f" {e.id}. {e.nombre}")
        empresa_id = int(input("Ingresa el ID de la Empresa: "))

        rol = db.query(Rol).filter(Rol.id == rol_id).first()
        
        fabrica_id = None
        oficina_id = None

        if rol.nombre == "Jefe de Planta":
            fabricas = db.query(Fabrica).filter(Fabrica.empresa_id == empresa_id).all()
            print("\n--- FÁBRICAS DISPONIBLES ---")
            for f in fabricas:
                print(f" {f.id}. {f.nombre}")
            fabrica_id = int(input("Selecciona a qué Fábrica pertenecerá (ID): "))

        elif rol.nombre == "Cajero":
            oficinas = db.query(Oficina).join(Fabrica).filter(Fabrica.empresa_id == empresa_id).all()
            print("\n--- OFICINAS DE VENTAS DISPONIBLES ---")
            for o in oficinas:
                print(f" {o.id}. {o.nombre}")
            oficina_id = int(input("Selecciona a qué Oficina pertenecerá (ID): "))
        
        # Crear
        nuevo_user = Usuario(
            email=email,
            hashed_password=get_password_hash(pwd),
            nombre_completo=nombre,
            rol_id=rol_id,
            empresa_id=empresa_id,
            fabrica_id=fabrica_id,
            oficina_id=oficina_id,
            activo=True
        )
        db.add(nuevo_user)
        db.commit()
        db.refresh(nuevo_user)
        print(f"\n✅ ¡ÉXITO! Usuario '{nombre}' creado correctamente con el email '{email}' y rol '{rol.nombre}'.")
    
    except Exception as e:
        print(f"\n❌ Ocurrió un error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_user()
