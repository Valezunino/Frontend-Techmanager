import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type TipoMovimiento = 'ENTRADA' | 'SALIDA' | 'MERMA';
export interface MovimientoStock { id: number; producto_id: number; usuario_id: number; fecha: string; tipo: TipoMovimiento | 'VENTA'; cantidad: number; motivo: string | null; venta_id: number | null; }
export interface MovimientoGuardar { productoId: number; tipo: TipoMovimiento; cantidad: number; motivo: string; }
export interface MovimientoResultado { id: number; productoId: number; stock: number; }
@Injectable({providedIn:'root'})
export class MovimientoStockService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/movimientos-stock`;
  listar(productoId: number) { return this.http.get<MovimientoStock[]>(`${this.url}/${productoId}`); }
  registrar(datos: MovimientoGuardar) { return this.http.post<MovimientoResultado>(this.url, datos); }
}
