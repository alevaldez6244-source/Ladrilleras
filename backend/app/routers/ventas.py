from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.routers.deps import get_db, get_current_active_user
from app.db.models_ventas import Cliente, Venta, DetalleVenta
from app.db.models import Oficina
from app.db.models_inventario import Producto, MovimientoInventario
from app.db.models import Usuario

router = APIRouter()

# --- SCHEMAS ---
class ClienteCreate(BaseModel):
    empresa_id: int
    nombre: str
    telefono: Optional[str] = None
    documento: Optional[str] = None

class ClienteOut(BaseModel):
    id: int
    nombre: str
    telefono: Optional[str]
    documento: Optional[str]
    class Config: from_attributes = True

class DetalleVentaCreate(BaseModel):
    producto_id: int
    cantidad: float
    precio_unitario: float

class VentaCreate(BaseModel):
    oficina_id: int
    cliente_id: Optional[int] = None
    tipo_pago: str = "CONTADO"
    detalles: List[DetalleVentaCreate]
    tiene_flete: bool = False
    nombre_chofer: Optional[str] = None
    placa_vehiculo: Optional[str] = None
    costo_flete: Optional[float] = 0.0
    observaciones: Optional[str] = None

class VentaOut(BaseModel):
    id: int
    tipo_pago: str
    total: float
    saldo_pendiente: float
    tiene_flete: bool
    class Config: from_attributes = True

# --- CLIENTES ---
@router.get("/clientes", response_model=List[ClienteOut])
def listar_clientes(empresa_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    return db.query(Cliente).filter(Cliente.empresa_id == empresa_id, Cliente.activo == True).all()

@router.post("/clientes", response_model=ClienteOut)
def crear_cliente(data: ClienteCreate, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    c = Cliente(**data.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c

# --- VENTAS ---
@router.get("/ventas")
def listar_ventas(oficina_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    ventas = db.query(Venta).filter(Venta.oficina_id == oficina_id).order_by(Venta.id.desc()).limit(50).all()
    return [{"id": v.id, "tipo_pago": v.tipo_pago, "total": v.total, "saldo_pendiente": v.saldo_pendiente, "tiene_flete": v.tiene_flete} for v in ventas]

@router.post("/ventas", response_model=VentaOut)
def crear_venta(data: VentaCreate, db: Session = Depends(get_db), user: Usuario = Depends(get_current_active_user)):
    total = sum(d.cantidad * d.precio_unitario for d in data.detalles)
    if data.tiene_flete and data.costo_flete:
        total += data.costo_flete

    saldo = total if data.tipo_pago == "CREDITO" else 0.0

    venta = Venta(
        oficina_id=data.oficina_id,
        cliente_id=data.cliente_id,
        usuario_id=user.id,
        tipo_pago=data.tipo_pago,
        total=total,
        saldo_pendiente=saldo,
        tiene_flete=data.tiene_flete,
        nombre_chofer=data.nombre_chofer,
        placa_vehiculo=data.placa_vehiculo,
        costo_flete=data.costo_flete,
        observaciones=data.observaciones,
    )
    db.add(venta)
    db.flush()

    for det in data.detalles:
        subtotal = det.cantidad * det.precio_unitario
        d = DetalleVenta(
            venta_id=venta.id,
            producto_id=det.producto_id,
            cantidad=det.cantidad,
            precio_unitario=det.precio_unitario,
            subtotal=subtotal,
        )
        db.add(d)
        # Descontar stock
        p = db.query(Producto).filter(Producto.id == det.producto_id).first()
        if p:
            p.stock_actual -= det.cantidad
            
            oficina = db.query(Oficina).filter(Oficina.id == data.oficina_id).first()
            if oficina:
                mov = MovimientoInventario(
                    fabrica_id=oficina.fabrica_id,
                    producto_id=det.producto_id,
                tipo="VENTA",
                cantidad=-det.cantidad,
                motivo=f"Venta #{venta.id}",
                usuario_id=user.id,
            )
            db.add(mov)

    db.commit()
    db.refresh(venta)
    return venta
