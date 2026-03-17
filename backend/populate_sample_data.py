import os
import sys
from dotenv import load_dotenv
from datetime import datetime, timezone

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.db.database import SessionLocal
from sqlalchemy import text

def generate_and_insert_data():
    load_dotenv()
    db = SessionLocal()
    
    inserts_log = []
    
    try:
        # Clean specific tables but KEEP usuarios and roles
        print("🧹 Limpiando datos antiguos (excepto usuarios y roles)...")
        # To avoid FK constraint errors when deleting empresas if users belong to them, 
        # we will update the existing empresa instead of deleting it, and only truncate the rest.
        tables_to_truncate = [
            "detalles_venta", "ventas", "clientes", 
            "movimientos_inventario", "productos", 
            "lotes_produccion", "hornos", "registro_clima"
        ]
        
        for table in tables_to_truncate:
            db.execute(text(f"TRUNCATE TABLE {table} CASCADE;"))
            
        # Get existing empresa ID and update it
        res = db.execute(text("SELECT id FROM empresas ORDER BY id LIMIT 1;"))
        empresa_norte_id = res.scalar()
        
        if empresa_norte_id:
            db.execute(text(f"UPDATE empresas SET nombre='Ladrillera Norte' WHERE id={empresa_norte_id};"))
            inserts_log.append(f"-- UPDATE empresas SET nombre='Ladrillera Norte' WHERE id={empresa_norte_id};")
        else:
            res = db.execute(text("INSERT INTO empresas (nombre, nit, activo, creado_en) VALUES ('Ladrillera Norte', '111111111', true, NOW()) RETURNING id;"))
            empresa_norte_id = res.scalar()
            inserts_log.append(f"INSERT INTO empresas (nombre, nit, activo, creado_en) VALUES ('Ladrillera Norte', '111111111', true, NOW());")
            
        # 1. EMPRESAS (Plantas) - Add Ladrillera Sur
        res = db.execute(text("INSERT INTO empresas (nombre, nit, activo, creado_en) VALUES ('Ladrillera Sur', '999999999', true, NOW()) RETURNING id;"))
        empresa_sur_id = res.scalar()
        inserts_log.append(f"INSERT INTO empresas (nombre, nit, activo, creado_en) VALUES ('Ladrillera Sur', '999999999', true, NOW());")
        
        empresas = [empresa_norte_id, empresa_sur_id]
        nombres_empresas = ["Norte", "Sur"]

        # 2. HORNOS (5 por planta mínimo)
        hornos_ids = {empresa_norte_id: [], empresa_sur_id: []}
        for i, emp_id in enumerate(empresas):
            for j in range(1, 6):
                query = f"INSERT INTO hornos (empresa_id, nombre, capacidad_estimada, activo) VALUES ({emp_id}, 'Horno {j} {nombres_empresas[i]}', {(j*1000)+5000}, true) RETURNING id;"
                res = db.execute(text(query))
                hornos_ids[emp_id].append(res.scalar())
                inserts_log.append(f"INSERT INTO hornos (empresa_id, nombre, capacidad_estimada, activo) VALUES ({emp_id}, 'Horno {j} {nombres_empresas[i]}', {(j*1000)+5000}, true);")

        # Get a user id to attribute the registers to
        res = db.execute(text("SELECT id FROM usuarios LIMIT 1;"))
        user_id = res.scalar() or 1

        # 3. PRODUCTOS (Inventario)
        productos_datos = [
            ("Ladrillo Hueco", "LADRILLO", "UNIDAD", 1.5, 10000, 2000),
            ("Ladrillo Macizo", "LADRILLO", "UNIDAD", 2.0, 8000, 1500),
            ("Arena Fina", "AGREGADO", "METRO_CUBICO", 45.0, 100, 20),
            ("Grava", "AGREGADO", "VOLQUETA", 150.0, 50, 5)
        ]
        
        productos_ids = {empresa_norte_id: [], empresa_sur_id: []}
        for emp_id in empresas:
            for nombre, cat, um, precio, stock_act, stock_min in productos_datos:
                query = f"INSERT INTO productos (empresa_id, nombre, categoria, unidad_medida, precio_base, stock_actual, stock_minimo, activo) VALUES ({emp_id}, '{nombre}', '{cat}', '{um}', {precio}, {stock_act}, {stock_min}, true) RETURNING id;"
                res = db.execute(text(query))
                prod_id = res.scalar()
                productos_ids[emp_id].append((prod_id, precio))
                inserts_log.append(f"INSERT INTO productos (empresa_id, nombre, categoria, unidad_medida, precio_base, stock_actual, stock_minimo, activo) VALUES ({emp_id}, '{nombre}', '{cat}', '{um}', {precio}, {stock_act}, {stock_min}, true);")
                
                # Movimiento inicial (INGRESO)
                query_mov = f"INSERT INTO movimientos_inventario (empresa_id, producto_id, tipo, cantidad, motivo, fecha, usuario_id) VALUES ({emp_id}, {prod_id}, 'INGRESO', {stock_act}, 'Inventario Inicial', NOW(), {user_id});"
                db.execute(text(query_mov))
                inserts_log.append(f"INSERT INTO movimientos_inventario (empresa_id, producto_id, tipo, cantidad, motivo, fecha, usuario_id) VALUES ({emp_id}, {prod_id}, 'INGRESO', {stock_act}, 'Inventario Inicial', NOW(), {user_id});")

        # 4. CLIENTES
        clientes_datos = [
            ("Constructora Alfa", "555-0101", "NIT-101"),
            ("Ingeniería Beta", "555-0202", "NIT-202"),
            ("Juan Perez", "555-0303", "CI-303")
        ]
        
        clientes_ids = {empresa_norte_id: [], empresa_sur_id: []}
        for emp_id in empresas:
            for nombre, tel, doc in clientes_datos:
                query = f"INSERT INTO clientes (empresa_id, nombre, telefono, documento, activo) VALUES ({emp_id}, '{nombre}', '{tel}', '{doc}', true) RETURNING id;"
                res = db.execute(text(query))
                clientes_ids[emp_id].append(res.scalar())
                inserts_log.append(f"INSERT INTO clientes (empresa_id, nombre, telefono, documento, activo) VALUES ({emp_id}, '{nombre}', '{tel}', '{doc}', true);")

        # 5. VENTAS Y DETALLES
        for emp_id in empresas:
            for i, cliente_id in enumerate(clientes_ids[emp_id]):
                tipo_pago = "CONTADO" if i % 2 == 0 else "CREDITO"
                tiene_flete = str(i % 2 != 0).lower()
                
                query_venta = f"INSERT INTO ventas (empresa_id, cliente_id, usuario_id, fecha, tipo_pago, total, saldo_pendiente, tiene_flete, nombre_chofer, placa_vehiculo, costo_flete, observaciones) VALUES ({emp_id}, {cliente_id}, {user_id}, NOW(), '{tipo_pago}', 0, 0, {tiene_flete}, 'Chofer {i}', 'ABC-{100+i}', 50.0, 'Venta de prueba {i}') RETURNING id;"
                res = db.execute(text(query_venta))
                venta_id = res.scalar()
                inserts_log.append(f"INSERT INTO ventas (empresa_id, cliente_id, usuario_id, fecha, tipo_pago, total, saldo_pendiente, tiene_flete, nombre_chofer, placa_vehiculo, costo_flete, observaciones) VALUES ({emp_id}, {cliente_id}, {user_id}, NOW(), '{tipo_pago}', 0, 0, {tiene_flete}, 'Chofer {i}', 'ABC-{100+i}', 50.0, 'Venta de prueba {i}');")
                
                # 2 detalles por venta
                total_venta = 0
                for j in range(2):
                    prod_id, precio_base = productos_ids[emp_id][j]
                    cantidad = 100 * (j+1)
                    subtotal = cantidad * precio_base
                    total_venta += subtotal
                    
                    query_det = f"INSERT INTO detalles_venta (venta_id, producto_id, cantidad, precio_unitario, subtotal) VALUES ({venta_id}, {prod_id}, {cantidad}, {precio_base}, {subtotal});"
                    db.execute(text(query_det))
                    inserts_log.append(query_det)
                    
                # Update total
                saldo = total_venta if tipo_pago == "CREDITO" else 0
                db.execute(text(f"UPDATE ventas SET total = {total_venta}, saldo_pendiente = {saldo} WHERE id = {venta_id};"))
                inserts_log.append(f"UPDATE ventas SET total = {total_venta}, saldo_pendiente = {saldo} WHERE id = {venta_id};")

        db.commit()
        
        # Save inserts to txt file
        with open("C:/Users/Perydox/Desktop/Proyecto Ladrilleras/INSERT_QUERIES_PRUEBA.txt", "w", encoding="utf-8") as f:
            f.write("-- Consultas INSERT utilizadas para generar los datos ficticios\n\n")
            for line in inserts_log:
                f.write(line + "\n")
                
        print("✨ ¡Listo! Datos de prueba creados exitosamente.")

    except Exception as e:
        db.rollback()
        print(f"💥 Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    generate_and_insert_data()
