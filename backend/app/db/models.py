from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.db.database import Base

class Empresa(Base):
    __tablename__ = "empresas"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, index=True, nullable=False)
    nit = Column(String, unique=True, index=True, nullable=True)
    activo = Column(Boolean, default=True)
    creado_en = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

class Fabrica(Base):
    __tablename__ = "fabricas"
    id = Column(Integer, primary_key=True, index=True)
    empresa_id = Column(Integer, ForeignKey("empresas.id"), nullable=False)
    nombre = Column(String, index=True, nullable=False)
    ubicacion = Column(String, nullable=True)
    activo = Column(Boolean, default=True)
    
    empresa = relationship("Empresa")

class Oficina(Base):
    __tablename__ = "oficinas"
    id = Column(Integer, primary_key=True, index=True)
    fabrica_id = Column(Integer, ForeignKey("fabricas.id"), nullable=False)
    nombre = Column(String, index=True, nullable=False)
    ubicacion = Column(String, nullable=True)
    activo = Column(Boolean, default=True)
    
    fabrica = relationship("Fabrica")

class Rol(Base):
    __tablename__ = "roles"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, unique=True, index=True, nullable=False) # e.g. Administrador Global, Propietario, Jefe de Planta, Cajero
    descripcion = Column(String, nullable=True)

class Usuario(Base):
    __tablename__ = "usuarios"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    nombre_completo = Column(String, nullable=False)
    activo = Column(Boolean, default=True)
    creado_en = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    
    # Jerarquía (pueden ser nulos dependiendo del rol)
    empresa_id = Column(Integer, ForeignKey("empresas.id"), nullable=True)
    fabrica_id = Column(Integer, ForeignKey("fabricas.id"), nullable=True)
    oficina_id = Column(Integer, ForeignKey("oficinas.id"), nullable=True)
    
    rol_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    
    empresa = relationship("Empresa")
    fabrica = relationship("Fabrica")
    oficina = relationship("Oficina")
    rol = relationship("Rol")
