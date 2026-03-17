from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Date, Enum, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import enum
from app.db.database import Base

class ClimaTipo(str, enum.Enum):
    SOLEADO = "Soleado"
    LLUVIA = "Lluvia"
    NUBLADO = "Nublado"
    HELADA = "Helada"

class RegistroClima(Base):
    __tablename__ = "registro_clima"
    id = Column(Integer, primary_key=True, index=True)
    empresa_id = Column(Integer, ForeignKey("empresas.id"))
    fecha = Column(Date, index=True, nullable=False)
    condicion = Column(Enum(ClimaTipo), nullable=False)
    temperatura = Column(Float, nullable=True) # opcional extra
    usuario_id = Column(Integer, ForeignKey("usuarios.id"))
    
    empresa = relationship("Empresa")
    usuario = relationship("Usuario")

class Horno(Base):
    __tablename__ = "hornos"
    id = Column(Integer, primary_key=True, index=True)
    empresa_id = Column(Integer, ForeignKey("empresas.id"))
    nombre = Column(String, nullable=False)
    capacidad_estimada = Column(Integer, nullable=True)
    activo = Column(Boolean, default=True)

class LoteProduccion(Base):
    __tablename__ = "lotes_produccion"
    id = Column(Integer, primary_key=True, index=True)
    empresa_id = Column(Integer, ForeignKey("empresas.id"))
    horno_id = Column(Integer, ForeignKey("hornos.id"), nullable=False)
    fecha_inicio = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    fecha_cierre = Column(DateTime(timezone=True), nullable=True)
    combustible_estimado = Column(Float, nullable=False) # ej. toneladas de leña
    combustible_tipo = Column(String, nullable=False)
    estado = Column(String, default="EN_QUEMADO") # EN_QUEMADO, CLASIFICADO
    
    # Clasificación de calidad (se llena al cerrar el lote)
    cantidad_primera = Column(Integer, default=0)
    cantidad_segunda = Column(Integer, default=0)
    cantidad_mermas = Column(Integer, default=0)
    
    usuario_creador = Column(Integer, ForeignKey("usuarios.id"))
    usuario_clasificador = Column(Integer, ForeignKey("usuarios.id"), nullable=True)
    
    horno = relationship("Horno")
    empresa = relationship("Empresa")
