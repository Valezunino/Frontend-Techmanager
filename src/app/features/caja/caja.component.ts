import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { forkJoin, Observable } from 'rxjs';
import { CajaService } from '../../core/caja/caja.service';
import { CajaListado, CajaResumen, TipoMovimientoCaja, moneda, montoValido } from '../../core/caja/caja.model';
import { mensajeApi } from '../../core/api/error';

@Component({selector:'app-caja',standalone:true,imports:[FormsModule,DatePipe],templateUrl:'./caja.component.html',styleUrl:'./caja.component.css'})
export class CajaComponent implements OnInit {
  private readonly api = inject(CajaService);
  readonly caja = signal<CajaResumen | null>(null);
  readonly historial = signal<CajaListado[]>([]);
  readonly detalle = signal<CajaResumen | null>(null);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly detalleCargando = signal(false);
  readonly disponible = signal(false);
  readonly error = signal('');
  readonly exito = signal('');
  readonly moneda = moneda;
  montoInicial: number | null = 0;
  monto: number | null = null;
  tipo: TipoMovimientoCaja = 'INGRESO';
  concepto = '';
  efectivoContado: number | null = null;

  ngOnInit() { this.cargar(); }
  cargar() {
    if (this.guardando()) return;
    this.cargando.set(true); this.disponible.set(false); this.error.set('');
    forkJoin({caja:this.api.abierta(),historial:this.api.listar()}).subscribe({
      next: datos => { this.caja.set(datos.caja); this.historial.set(datos.historial); this.cargando.set(false); this.disponible.set(true); },
      error: e => { this.error.set(mensajeApi(e)); this.cargando.set(false); }
    });
  }
  abrir() {
    if (this.guardando() || !this.disponible() || this.caja()) return;
    if (!montoValido(this.montoInicial)) { this.error.set('Ingresá un monto inicial válido.'); return; }
    this.operar(this.api.abrir(this.montoInicial), 'Caja abierta.', () => {this.montoInicial=0;});
  }
  registrar() {
    const caja = this.caja();
    if (!caja || this.guardando() || !this.disponible()) return;
    if (!montoValido(this.monto,false) || !this.concepto.trim()) { this.error.set('Ingresá un monto mayor a cero y un concepto.'); return; }
    this.operar(this.api.movimiento(caja.id,this.tipo,this.monto,this.concepto.trim()), 'Movimiento registrado.', () => {this.monto=null;this.concepto='';});
  }
  cerrar() {
    const caja=this.caja();
    if (!caja || this.guardando() || !this.disponible()) return;
    if (!montoValido(this.efectivoContado)) {this.error.set('Ingresá el efectivo contado.');return;}
    if (!confirm('¿Cerrar la caja? No se podrán registrar más ventas en esta sesión.')) return;
    this.operar(this.api.cerrar(caja.id,this.efectivoContado), 'Caja cerrada.', () => {this.efectivoContado=null;}, true);
  }
  verDetalle(id:number) {
    if(this.detalleCargando()) return;
    this.detalleCargando.set(true);this.detalle.set(null);this.error.set('');
    this.api.detalle(id).subscribe({next: d=>{this.detalle.set(d);this.detalleCargando.set(false);},error:e=>{this.error.set(mensajeApi(e));this.detalleCargando.set(false);}});
  }
  private operar(peticion:Observable<CajaResumen>, mensaje:string, limpiar:()=>void, cierre=false) {
    this.guardando.set(true);this.error.set('');this.exito.set('');
    peticion.subscribe({
      next:d=>{limpiar();this.exito.set(mensaje);this.caja.set(cierre?null:d);if(cierre)this.detalle.set(d);this.guardando.set(false);this.cargar();},
      error:e=>{this.error.set(mensajeApi(e)+' Revisá el estado antes de repetir la operación.');this.guardando.set(false);this.disponible.set(false);}
    });
  }
}
