import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductoService } from '../../core/inventario/inventario.service';
import { Producto, cantidadValida, importe, unidadTexto } from '../../core/inventario/inventario.model';
import { MedioPago, Venta, VentaDetalle, VentaResultado, VentaService } from '../../core/inventario/venta.service';
import { CajaService } from '../../core/caja/caja.service';
import { mensajeApi } from '../../core/api/error';
interface Linea {producto:Producto; cantidad:number;}
@Component({selector:'app-ventas',standalone:true,imports:[FormsModule,DatePipe,RouterLink],templateUrl:'./ventas.component.html',styleUrl:'./ventas.component.css'})
export class VentasComponent implements OnInit {
  private readonly productosApi = inject(ProductoService);
  private readonly api = inject(VentaService);
  private readonly cajaApi = inject(CajaService);
  readonly cajaId = signal<number|null>(null);
  readonly cajaCargando = signal(false);
  readonly cajaError = signal('');
  readonly categoria=signal(0); readonly fotosFallidas=signal<number[]>([]);
  readonly categorias=computed(()=>Array.from(new Map(this.productos().filter(p=>p.activo).map(p=>[p.categoria.id,p.categoria])).values()));
  readonly productos = signal<Producto[]>([]);
  readonly ventas = signal<Venta[]>([]);
  readonly lineas = signal<Linea[]>([]);
  readonly detalle = signal<VentaDetalle|null>(null);
  readonly ultima = signal<VentaResultado|null>(null);
  readonly error = signal(''); readonly errorHistorial = signal(''); readonly errorDetalle = signal('');
  readonly guardando = signal(false); readonly cargando = signal(false); readonly historialCargando = signal(false); readonly detalleCargando = signal(false);
  readonly busqueda = signal(''); readonly importe = importe; readonly unidadTexto = unidadTexto;
  readonly filtrados = computed(()=>this.productos().filter(p=>p.activo && p.stock>0 && (!this.categoria() || p.categoria.id===this.categoria()) && p.nombre.toLocaleLowerCase().includes(this.busqueda().trim().toLocaleLowerCase())));
  readonly total = computed(()=>this.lineas().reduce((s,l)=>s+this.subtotal(l),0));
  medioPago:MedioPago = 'EFECTIVO'; productoId=0; cantidad=1;
  ngOnInit(){this.cargarProductos();this.cargarVentas();this.cargarCaja();}
  cargarCaja(){
    if(this.guardando() || this.cajaCargando())return;
    this.cajaCargando.set(true);this.cajaId.set(null);this.cajaError.set('');
    this.cajaApi.abierta().subscribe({next:c=>{this.cajaId.set(c?.id ?? null);this.cajaCargando.set(false);},error:e=>{this.cajaError.set(mensajeApi(e));this.cajaCargando.set(false);}});
  }
  fotoFallida(id:number){this.fotosFallidas.update(ids=>ids.includes(id)?ids:[...ids,id]);}
  agregarRapido(p:Producto){if(this.guardando())return;this.elegir(p);this.cantidad=Math.min(1,p.stock);this.agregar();this.productoId=0;}
  cambiarCantidad(l:Linea,valor:number){if(this.guardando())return;this.error.set('');if(!cantidadValida(valor,l.producto.unidadVenta)||valor>l.producto.stock){this.error.set('Revisá la cantidad y el stock disponible.');return;}this.lineas.update(ls=>ls.map(x=>x.producto.id===l.producto.id?{...x,cantidad:valor}:x));this.ultima.set(null);}
  editarCantidad(l:Linea,event:Event){const input=event.target as HTMLInputElement;this.cambiarCantidad(l,input.valueAsNumber);input.value=String(this.lineas().find(x=>x.producto.id===l.producto.id)?.cantidad??l.cantidad);}
  ajustar(l:Linea,delta:number){if(this.guardando())return;const paso=l.producto.unidadVenta==='KG'?0.5:1;const valor=Math.round((l.cantidad+delta*paso)*1000)/1000;if(valor<=0){this.quitar(l.producto.id);return;}this.cambiarCantidad(l,valor);}
  seleccionado(){return this.productos().find(p=>p.id===this.productoId);}
  subtotal(l:Linea){return Math.round((l.producto.precioVenta*l.cantidad+Number.EPSILON)*100)/100;}
  cargarProductos(){
    this.cargando.set(true);
    this.productosApi.listar().subscribe({next:ps=>{this.productos.set(ps);this.fotosFallidas.set([]);this.cargando.set(false);},error:e=>{this.error.set(mensajeApi(e));this.cargando.set(false);}});
  }
  cargarVentas(){this.historialCargando.set(true);this.errorHistorial.set('');this.api.listar().subscribe({next:v=>{this.ventas.set(v);this.historialCargando.set(false);},error:e=>{this.errorHistorial.set(mensajeApi(e));this.historialCargando.set(false);}});}
  elegir(p:Producto){if(this.guardando())return;this.productoId=p.id;this.cantidad=1;}
  agregar(){
    if(this.guardando() || this.cargando())return;
    this.error.set(''); const p=this.seleccionado();
    if(!p || !p.activo || !cantidadValida(this.cantidad,p.unidadVenta)){this.error.set('Seleccioná un producto y una cantidad válida.');return;}
    const anterior=this.lineas().find(l=>l.producto.id===p.id);
    const cantidad=Math.round(((anterior?.cantidad??0)+this.cantidad)*1000)/1000;
    if(cantidad>p.stock){this.error.set('Stock insuficiente.');return;}
    if(!anterior && this.lineas().length>=100){this.error.set('Máximo 100 productos por venta.');return;}
    this.lineas.update(ls=>[...ls.filter(l=>l.producto.id!==p.id),{producto:p,cantidad}]);this.cantidad=1;this.ultima.set(null);
  }
  quitar(id:number){if(!this.guardando())this.lineas.update(ls=>ls.filter(l=>l.producto.id!==id));}
  confirmar(){
    if(this.guardando() || this.cargando())return;
    this.error.set('');this.ultima.set(null);
    const cajaId = this.cajaId();
    if(this.cajaCargando() || cajaId === null || !Number.isSafeInteger(cajaId) || cajaId<=0 || !this.lineas().length){this.error.set('Abrí una caja y agregá al menos un producto.');return;}
    if(!confirm('¿Confirmar la venta y descontar el stock?'))return;
    this.guardando.set(true);
    this.api.registrar({cajaId,medioPago:this.medioPago,items:this.lineas().map(l=>({productoId:l.producto.id,cantidad:l.cantidad}))}).subscribe({
      next:v=>{this.ultima.set(v);this.lineas.set([]);this.guardando.set(false);this.cargarProductos();this.cargarVentas();},
      error:e=>{this.error.set(mensajeApi(e)+' Si se interrumpió la conexión, revisá el historial antes de volver a confirmar.');this.guardando.set(false);this.cargarCaja();}
    });
  }
  verDetalle(id:number){this.detalle.set(null);this.errorDetalle.set('');this.detalleCargando.set(true);this.api.detalle(id).subscribe({next:d=>{this.detalle.set(d);this.detalleCargando.set(false);},error:e=>{this.errorDetalle.set(mensajeApi(e));this.detalleCargando.set(false);}});}
}
