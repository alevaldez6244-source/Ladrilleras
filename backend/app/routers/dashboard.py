from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timezone, date
from app.routers.deps import get_db, get_current_active_user
from app.db.models_ventas import Venta
from app.db.models_produccion import LoteProduccion
from app.db.models_inventario import Producto
from app.db.models import Usuario, Fabrica, Oficina

router = APIRouter()

@router.get("/dashboard")
def get_dashboard(empresa_id: int, db: Session = Depends(get_db), _: Usuario = Depends(get_current_active_user)):
    hoy = date.today()

    # Ingresos diarios (ventas de hoy de todas las oficinas de esa empresa)
    ingresos = db.query(func.sum(Venta.total)).join(Oficina).join(Fabrica).filter(
        Fabrica.empresa_id == empresa_id,
        func.date(Venta.fecha) == hoy
    ).scalar() or 0.0

    # Produccion diaria (lotes clasificados hoy, suma primera+segunda de todas las fabricas)
    lotes_hoy = db.query(LoteProduccion).join(Fabrica).filter(
        Fabrica.empresa_id == empresa_id,
        LoteProduccion.estado == "CLASIFICADO",
        func.date(LoteProduccion.fecha_cierre) == hoy
    ).all()
    produccion = sum((l.cantidad_primera + l.cantidad_segunda) for l in lotes_hoy)

    # Alertas de stock (productos bajo el minimo en todas las fabricas)
    alertas = db.query(Producto).join(Fabrica).filter(
        Fabrica.empresa_id == empresa_id,
        Producto.activo == True,
        Producto.stock_actual <= Producto.stock_minimo
    ).all()

    return {
        "ingresos_diarios": round(ingresos, 2),
        "produccion_diaria": produccion,
        "alertas_stock": [
            {"id": p.id, "nombre": p.nombre, "stock_actual": p.stock_actual, "stock_minimo": p.stock_minimo}
            for p in alertas
        ],
    }
