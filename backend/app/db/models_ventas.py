from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.db.database import Base

class Cliente(Base):
    __tablename__ = "clientes"
    id = Column(Integer, primary_key=True, index=True)
    empresa_id = Column(Integer, ForeignKey("empresas.id"))
    nombre = Column(String, nullable=False)
    telefono = Column(String, nullable=True)
    documento = Column(String, nullable=True)
    activo = Column(Boolean, default=True)

    empresa = relationship("Empresa")

class Venta(Base):
    __tablename__ = "ventas"
    id = Column(Integer, primary_key=True, index=True)
    oficina_id = Column(Integer, ForeignKey("oficinas.id"), nullable=False)
    cliente_id = Column(Integer, ForeignKey("clientes.id"), nullable=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"))
    fecha = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    tipo_pago = Column(String, nullable=False, default="CONTADO")  # CONTADO, CREDITO
    total = Column(Float, nullable=False, default=0.0)
    saldo_pendiente = Column(Float, default=0.0)
    # Logistica
    tiene_flete = Column(Boolean, default=False)
    nombre_chofer = Column(String, nullable=True)
    placa_vehiculo = Column(String, nullable=True)
    costo_flete = Column(Float, nullable=True, default=0.0)
    observaciones = Column(String, nullable=True)

    cliente = relationship("Cliente")
    oficina = relationship("Oficina")
    usuario = relationship("Usuario")
    detalles = relationship("DetalleVenta", back_populates="venta")

class DetalleVenta(Base):
    __tablename__ = "detalles_venta"
    id = Column(Integer, primary_key=True, index=True)
    venta_id = Column(Integer, ForeignKey("ventas.id"))
    producto_id = Column(Integer, ForeignKey("productos.id"))
    cantidad = Column(Float, nullable=False)
    precio_unitario = Column(Float, nullable=False)
    subtotal = Column(Float, nullable=False)

    venta = relationship("Venta", back_populates="detalles")
    producto = relationship("Producto")
