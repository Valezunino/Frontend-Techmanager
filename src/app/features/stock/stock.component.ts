import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ProductoService } from '../../core/inventario/inventario.service';
import { Producto, cantidadValida, unidadTexto } from '../../core/inventario/inventario.model';
import { MovimientoStock, MovimientoStockService, TipoMovimiento } from '../../core/inventario/movimiento-stock.service';
import { mensajeApi } from '../../core/api/error';

@Component({selector:'app-stock',standalone:true,imports:[FormsModule,RouterLink,DatePipe],templateUrl:'./stock.component.html'})
export class StockComponent implements OnInit {
  private readonly productosApi = inject(ProductoService);
  private readonly api = inject(MovimientoStockService);
  private readonly route = inject(ActivatedRoute);
  readonly productos = signal<Producto[]>([]);
  readonly movimientos = signal<MovimientoStock[]>([]);
  readonly error = signal(''); readonly exito = signal('');
  readonly cargando = signal(false); readonly guardando = signal(false); readonly historialCargando = signal(false);
  readonly agotados=computed(()=>this.productos().filter(p=>p.activo && p.stock===0).length);
  readonly bajos=computed(()=>this.productos().filter(p=>p.activo && p.stock>0 && p.stock<=p.stockMinimo).length);
  readonly unidadTexto = unidadTexto;
  productoId = 0; tipo: TipoMovimiento = 'ENTRADA'; cantidad = 1; motivo = '';
  ngOnInit() { this.productoId = Number(this.route.snapshot.queryParamMap.get('productoId')) || 0; this.cargar(); }
  seleccionado() { return this.productos().find(p => p.id === this.productoId); }
  cargar() {
    this.cargando.set(true);
    this.productosApi.listar().subscribe({next: productos => {
      this.productos.set(productos); this.cargando.set(false);
      if (!this.seleccionado()) this.productoId = productos[0]?.id ?? 0;
      this.historial();
    },error:e=>{this.error.set(mensajeApi(e));this.cargando.set(false);}});
  }
  historial() {
    const id = this.productoId;
    this.movimientos.set([]); this.historialCargando.set(!!id);
    if (!id) return;
    this.api.listar(id).subscribe({next: datos=>{if(this.productoId === id){this.movimientos.set(datos);this.historialCargando.set(false);}},error:e=>{if(this.productoId === id){this.error.set(mensajeApi(e));this.historialCargando.set(false);}}});
  }
  registrar() {
    if(this.guardando() || this.cargando()) return;
    this.error.set(''); this.exito.set('');
    const p = this.seleccionado();
    if(!p || !p.activo || !cantidadValida(this.cantidad,p.unidadVenta) || !this.motivo.trim()) {this.error.set('Revisá el producto, la cantidad y el motivo.');return;}
    if(this.tipo !== 'ENTRADA' && this.cantidad > p.stock){this.error.set('Stock insuficiente.');return;}
    this.guardando.set(true);
    this.api.registrar({productoId:p.id,tipo:this.tipo,cantidad:this.cantidad,motivo:this.motivo.trim()}).subscribe({
      next:r=>{this.exito.set(`Movimiento registrado. Stock actual: ${r.stock} ${unidadTexto(p.unidadVenta)}.`);this.motivo='';this.cantidad=1;this.guardando.set(false);this.cargar();},
      error:e=>{this.error.set(mensajeApi(e));this.guardando.set(false);}
    });
  }
}
