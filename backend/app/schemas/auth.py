from pydantic import BaseModel, EmailStr
from typing import Optional

# Token
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenPayload(BaseModel):
    sub: Optional[int] = None

# Rol
class RolBase(BaseModel):
    nombre: str
    descripcion: Optional[str] = None

class RolCreate(RolBase):
    pass

class Rol(RolBase):
    id: int
    class Config:
        from_attributes = True

# Empresa
class EmpresaBase(BaseModel):
    nombre: str
    nit: Optional[str] = None
    activo: Optional[bool] = True

class EmpresaCreate(EmpresaBase):
    pass

class Empresa(EmpresaBase):
    id: int
    class Config:
        from_attributes = True

# Usuario - respuesta con rol y empresa anidados
class UsuarioBase(BaseModel):
    email: EmailStr
    nombre_completo: str
    activo: Optional[bool] = True
    empresa_id: Optional[int] = None
    rol_id: int

class UsuarioCreate(UsuarioBase):
    password: str

class Usuario(UsuarioBase):
    id: int
    rol: Optional[Rol] = None
    empresa: Optional[Empresa] = None
    class Config:
        from_attributes = True
