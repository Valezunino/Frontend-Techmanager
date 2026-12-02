import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CajaListado, CajaResumen, TipoMovimientoCaja } from './caja.model';

@Injectable({providedIn:'root'})
export class CajaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/cajas`;
  abierta() { return this.http.get<CajaResumen | null>(`${this.url}/abierta`); }
  listar() { return this.http.get<CajaListado[]>(this.url); }
  detalle(id: number) { return this.http.get<CajaResumen>(`${this.url}/${id}`); }
  abrir(montoInicial: number) { return this.http.post<CajaResumen>(`${this.url}/apertura`, {montoInicial}); }
  movimiento(id: number, tipo: TipoMovimientoCaja, monto: number, concepto: string) {
    return this.http.post<CajaResumen>(`${this.url}/${id}/movimientos`, {tipo,monto,concepto});
  }
  cerrar(id: number, efectivoContado: number) {
    return this.http.post<CajaResumen>(`${this.url}/${id}/cierre`, {efectivoContado});
  }
}
