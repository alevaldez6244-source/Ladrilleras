from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.routers.deps import get_db, get_current_active_user
from app.db.models_inventario import Producto, MovimientoInventario
from app.db.models import Usuario

router = APIRouter()

# --- SCHEMAS ---
class ProductoCreate(BaseModel):
    empresa_id: int
    nombre: str
    categoria: str  # LADRILLO, AGREGADO
    unidad_medida: str  # UNIDAD, METRO_CUBICO, VOLQUETA
    precio_base: float
    stock_actual: float = 0.0
    stock_minimo: float = 0.0

class ProductoOut(BaseModel):
    id: int
    nombre: str
    categoria: str
    unidad_medida: str
    precio_base: float
    stock_actual: float
    stock_minimo: float
    activo: bool
    class Config: from_attributes = True

class AjusteCreate(BaseModel):
    empresa_id: int
    producto_id: int
    cantidad: float  # positivo = ingreso, negativo = salida
    motivo: str

# --- PRODUCTOS ---
@router.get("/productos", response_model=List[ProductoOut])
def listar_productos(empresa_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    return db.query(Producto).filter(Producto.empresa_id == empresa_id, Producto.activo == True).all()

@router.post("/productos", response_model=ProductoOut)
def crear_producto(data: ProductoCreate, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    p = Producto(**data.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)
    return p

@router.put("/productos/{producto_id}", response_model=ProductoOut)
def actualizar_producto(producto_id: int, data: ProductoCreate, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    p = db.query(Producto).filter(Producto.id == producto_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    for k, v in data.model_dump().items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return p

# --- AJUSTE DE STOCK ---
@router.post("/ajuste")
def ajustar_stock(data: AjusteCreate, db: Session = Depends(get_db), user: Usuario = Depends(get_current_active_user)):
    p = db.query(Producto).filter(Producto.id == data.producto_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    p.stock_actual += data.cantidad
    mov = MovimientoInventario(
        empresa_id=data.empresa_id,
        producto_id=data.producto_id,
        tipo="AJUSTE",
        cantidad=data.cantidad,
        motivo=data.motivo,
        usuario_id=user.id
    )
    db.add(mov)
    db.commit()
    return {"ok": True, "stock_nuevo": p.stock_actual}

@router.get("/movimientos")
def listar_movimientos(empresa_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    movs = db.query(MovimientoInventario).filter(MovimientoInventario.empresa_id == empresa_id).order_by(MovimientoInventario.id.desc()).limit(50).all()
    return [{"id": m.id, "tipo": m.tipo, "cantidad": m.cantidad, "motivo": m.motivo, "producto_id": m.producto_id} for m in movs]
