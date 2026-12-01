import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
export type MedioPago = 'EFECTIVO' | 'DEBITO' | 'CREDITO' | 'TRANSFERENCIA' | 'QR';
export interface VentaGuardar { cajaId: number; medioPago: MedioPago; items: {productoId: number; cantidad: number}[]; }
export interface VentaResultado {id:number; cajaId:number; medioPago:MedioPago; total:number;}
export interface Venta {id:number; caja_id:number; usuario_id:number; fecha:string; medio_pago:MedioPago; total:number;}
export interface DetalleVenta {id:number; producto_id:number; nombre_producto:string; unidad_venta:'UNIDAD'|'KG'; cantidad:number; precio_unitario:number; subtotal:number;}
export interface VentaDetalle extends Venta {items:DetalleVenta[];}
@Injectable({providedIn:'root'})
export class VentaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/ventas`;
  listar(){return this.http.get<Venta[]>(this.url);}
  detalle(id:number){return this.http.get<VentaDetalle>(`${this.url}/${id}`);}
  registrar(datos:VentaGuardar){return this.http.post<VentaResultado>(this.url,datos);}
}
