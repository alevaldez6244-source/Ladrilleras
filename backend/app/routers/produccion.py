from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from pydantic import BaseModel
from app.routers.deps import get_db, get_current_active_user
from app.db.models_produccion import RegistroClima, Horno, LoteProduccion, ClimaTipo
from app.db.models import Usuario

router = APIRouter()

# --- SCHEMAS ---
class ClimaCreate(BaseModel):
    empresa_id: int
    fecha: date
    condicion: ClimaTipo
    temperatura: Optional[float] = None

class HornoCreate(BaseModel):
    empresa_id: int
    nombre: str
    capacidad_estimada: Optional[int] = None

class HornoOut(BaseModel):
    id: int
    nombre: str
    capacidad_estimada: Optional[int]
    activo: bool
    class Config: from_attributes = True

class LoteCreate(BaseModel):
    empresa_id: int
    horno_id: int
    combustible_estimado: float
    combustible_tipo: str

class LoteClasificar(BaseModel):
    cantidad_primera: int
    cantidad_segunda: int
    cantidad_mermas: int

class LoteOut(BaseModel):
    id: int
    horno_id: int
    combustible_estimado: float
    combustible_tipo: str
    estado: str
    cantidad_primera: int
    cantidad_segunda: int
    cantidad_mermas: int
    class Config: from_attributes = True

# --- CLIMA ---
@router.post("/clima")
def registrar_clima(data: ClimaCreate, db: Session = Depends(get_db), user: Usuario = Depends(get_current_active_user)):
    registro = RegistroClima(**data.model_dump(), usuario_id=user.id)
    db.add(registro)
    db.commit()
    db.refresh(registro)
    return {"ok": True, "id": registro.id}

@router.get("/clima")
def listar_clima(empresa_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    registros = db.query(RegistroClima).filter(RegistroClima.empresa_id == empresa_id).order_by(RegistroClima.fecha.desc()).limit(30).all()
    return [{"id": r.id, "fecha": str(r.fecha), "condicion": r.condicion} for r in registros]

# --- HORNOS ---
@router.get("/hornos", response_model=List[HornoOut])
def listar_hornos(empresa_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    return db.query(Horno).filter(Horno.empresa_id == empresa_id, Horno.activo == True).all()

@router.post("/hornos", response_model=HornoOut)
def crear_horno(data: HornoCreate, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    h = Horno(**data.model_dump())
    db.add(h)
    db.commit()
    db.refresh(h)
    return h

# --- LOTES DE PRODUCCION ---
@router.get("/lotes", response_model=List[LoteOut])
def listar_lotes(empresa_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    return db.query(LoteProduccion).filter(LoteProduccion.empresa_id == empresa_id).order_by(LoteProduccion.id.desc()).all()

@router.post("/lotes", response_model=LoteOut)
def crear_lote(data: LoteCreate, db: Session = Depends(get_db), user: Usuario = Depends(get_current_active_user)):
    lote = LoteProduccion(**data.model_dump(), usuario_creador=user.id, estado="EN_QUEMADO")
    db.add(lote)
    db.commit()
    db.refresh(lote)
    return lote

@router.put("/lotes/{lote_id}/clasificar", response_model=LoteOut)
def clasificar_lote(lote_id: int, data: LoteClasificar, db: Session = Depends(get_db), user: Usuario = Depends(get_current_active_user)):
    from datetime import datetime, timezone
    lote = db.query(LoteProduccion).filter(LoteProduccion.id == lote_id).first()
    if not lote:
        raise HTTPException(status_code=404, detail="Lote no encontrado")
    lote.cantidad_primera = data.cantidad_primera
    lote.cantidad_segunda = data.cantidad_segunda
    lote.cantidad_mermas = data.cantidad_mermas
    lote.estado = "CLASIFICADO"
    lote.fecha_cierre = datetime.now(timezone.utc)
    lote.usuario_clasificador = user.id
    db.commit()
    db.refresh(lote)
    return lote
