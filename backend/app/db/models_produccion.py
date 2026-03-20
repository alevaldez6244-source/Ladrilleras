from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.db.database import Base

class Horno(Base):
    __tablename__ = "hornos"
    id = Column(Integer, primary_key=True, index=True)
    fabrica_id = Column(Integer, ForeignKey("fabricas.id"), nullable=False)
    nombre = Column(String, nullable=False)
    capacidad_estimada = Column(Integer, nullable=True)
    activo = Column(Boolean, default=True)
    
    fabrica = relationship("Fabrica")
    activo = Column(Boolean, default=True)

class LoteProduccion(Base):
    __tablename__ = "lotes_produccion"
    id = Column(Integer, primary_key=True, index=True)
    fabrica_id = Column(Integer, ForeignKey("fabricas.id"), nullable=False)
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
    fabrica = relationship("Fabrica")
