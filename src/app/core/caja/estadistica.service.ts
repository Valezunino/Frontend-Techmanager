import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { EstadisticaDiaria, EstadisticaPeriodo } from './caja.model';

@Injectable({providedIn:'root'})
export class EstadisticaService {
  private readonly http = inject(HttpClient);
  diaria(fecha: string) {
    return this.http.get<EstadisticaDiaria>(`${environment.apiUrl}/estadisticas/diarias`, {params:{fecha}});
  }
  periodo(desde: string, hasta: string) {
    return this.http.get<EstadisticaPeriodo>(`${environment.apiUrl}/estadisticas/periodo`, {params:{desde,hasta}});
  }
}
