from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from pydantic import ValidationError
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.core import security
from app.core.config import settings
from app.db.models import Usuario
from app.schemas.auth import TokenPayload

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/login/access-token")

def get_current_user(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)) -> Usuario:
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        token_data = TokenPayload(**payload)
    except (JWTError, ValidationError):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Could not validate credentials",
        )
    user = db.query(Usuario).filter(Usuario.id == token_data.sub).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

from fastapi import Header

def get_current_active_user(
    current_user: Usuario = Depends(get_current_user),
    x_empresa_id: int = Header(None, alias="X-Empresa-Id"),
    x_fabrica_id: int = Header(None, alias="X-Fabrica-Id"),
    x_oficina_id: int = Header(None, alias="X-Oficina-Id")
) -> Usuario:
    if not current_user.activo:
        raise HTTPException(status_code=400, detail="Inactive user")

    rol_nombre = current_user.rol.nombre
    
    current_user.active_empresa_id = current_user.empresa_id
    current_user.active_fabrica_id = current_user.fabrica_id
    current_user.active_oficina_id = current_user.oficina_id

    if rol_nombre in ["Administrador Global", "Propietario"]:
        if x_empresa_id: current_user.active_empresa_id = x_empresa_id
        if x_fabrica_id: current_user.active_fabrica_id = x_fabrica_id
        if x_oficina_id: current_user.active_oficina_id = x_oficina_id
    elif rol_nombre == "Jefe de Planta":
        if x_fabrica_id and current_user.fabrica_id != x_fabrica_id:
            raise HTTPException(status_code=403, detail="Acceso denegado a esta fábrica")
    elif rol_nombre == "Cajero":
        if x_oficina_id and current_user.oficina_id != x_oficina_id:
            raise HTTPException(status_code=403, detail="Acceso denegado a esta oficina")

    return current_user
