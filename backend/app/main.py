from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.routers import auth, produccion, inventario, ventas, dashboard

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Set all CORS enabled origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to the Ladrilleras API"}

app.include_router(auth.router, prefix=f"{settings.API_V1_STR}", tags=["auth"])
app.include_router(produccion.router, prefix=f"{settings.API_V1_STR}/produccion", tags=["produccion"])
app.include_router(inventario.router, prefix=f"{settings.API_V1_STR}/inventario", tags=["inventario"])
app.include_router(ventas.router, prefix=f"{settings.API_V1_STR}/ventas", tags=["ventas"])
app.include_router(dashboard.router, prefix=f"{settings.API_V1_STR}", tags=["dashboard"])
