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

class FabricaBase(BaseModel):
    nombre: str
    ubicacion: Optional[str] = None
    activo: Optional[bool] = True
    empresa_id: int

class FabricaCreate(FabricaBase):
    pass

class Fabrica(FabricaBase):
    id: int
    class Config:
        from_attributes = True

class OficinaBase(BaseModel):
    nombre: str
    ubicacion: Optional[str] = None
    activo: Optional[bool] = True
    fabrica_id: int

class OficinaCreate(OficinaBase):
    pass

class Oficina(OficinaBase):
    id: int
    class Config:
        from_attributes = True

# Usuario - respuesta con rol y empresa anidados
class UsuarioBase(BaseModel):
    email: EmailStr
    nombre_completo: str
    activo: Optional[bool] = True
    empresa_id: Optional[int] = None
    fabrica_id: Optional[int] = None
    oficina_id: Optional[int] = None
    rol_id: int

class UsuarioCreate(UsuarioBase):
    password: str

class Usuario(UsuarioBase):
    id: int
    rol: Optional[Rol] = None
    empresa: Optional[Empresa] = None
    fabrica: Optional[Fabrica] = None
    oficina: Optional[Oficina] = None
    class Config:
        from_attributes = True
