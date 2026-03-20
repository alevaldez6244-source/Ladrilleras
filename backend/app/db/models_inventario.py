from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.db.database import Base

class Producto(Base):
    __tablename__ = "productos"
    id = Column(Integer, primary_key=True, index=True)
    fabrica_id = Column(Integer, ForeignKey("fabricas.id"), nullable=False)
    nombre = Column(String, nullable=False)
    categoria = Column(String, nullable=False)  # LADRILLO, AGREGADO
    unidad_medida = Column(String, nullable=False)  # UNIDAD, METRO_CUBICO, VOLQUETA
    precio_base = Column(Float, nullable=False, default=0.0)
    stock_actual = Column(Float, default=0.0)
    stock_minimo = Column(Float, default=0.0)
    activo = Column(Boolean, default=True)

    fabrica = relationship("Fabrica")

class MovimientoInventario(Base):
    __tablename__ = "movimientos_inventario"
    id = Column(Integer, primary_key=True, index=True)
    fabrica_id = Column(Integer, ForeignKey("fabricas.id"), nullable=False)
    producto_id = Column(Integer, ForeignKey("productos.id"))
    tipo = Column(String, nullable=False)  # INGRESO, AJUSTE, VENTA
    cantidad = Column(Float, nullable=False)
    motivo = Column(String, nullable=True)
    fecha = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    usuario_id = Column(Integer, ForeignKey("usuarios.id"))

    producto = relationship("Producto")
    fabrica = relationship("Fabrica")
    usuario = relationship("Usuario")
