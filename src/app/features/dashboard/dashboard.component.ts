import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ProductoService, CategoriaService, MarcaService } from '../../core/inventario/inventario.service';
import { Producto, unidadTexto, importe } from '../../core/inventario/inventario.model';
import { CajaService } from '../../core/caja/caja.service';
import { EstadisticaService } from '../../core/caja/estadistica.service';
import { CajaResumen, EstadisticaDiaria, fechaArgentina } from '../../core/caja/caja.model';
import { mensajeApi } from '../../core/api/error';
@Component({selector:'app-dashboard',standalone:true,imports:[RouterLink],templateUrl:'./dashboard.component.html'})
export class DashboardComponent implements OnInit {
  private readonly productosApi=inject(ProductoService);
  private readonly categoriasApi=inject(CategoriaService);
  private readonly marcasApi=inject(MarcaService);
  private readonly cajaApi=inject(CajaService); private readonly estadisticaApi=inject(EstadisticaService);
  readonly caja=signal<CajaResumen|null>(null); readonly cajaConsultada=signal(false); readonly diario=signal<EstadisticaDiaria|null>(null);
  readonly productos=signal<Producto[]>([]); readonly categorias=signal(0); readonly marcas=signal(0);
  readonly cargando=signal(true); readonly error=signal(''); readonly unidadTexto=unidadTexto; readonly importe=importe;
  readonly total=computed(()=>this.productos().length);
  readonly sinStock=computed(()=>this.productos().filter(p=>p.activo && p.stock===0).length);
  readonly stockBajo=computed(()=>this.productos().filter(p=>p.activo && p.stock>0 && p.stock<=p.stockMinimo).length);
  readonly valor=computed(()=>this.productos().reduce((acc,p)=>acc+p.precioCompra*p.stock,0));
  readonly alertas=computed(()=>this.productos().filter(p=>p.activo && (p.stock===0 || p.stock<=p.stockMinimo)).slice(0,6));
  readonly recientes=computed(()=>[...this.productos()].sort((a,b)=>b.id-a.id).slice(0,5));
  ngOnInit(){this.cargar();this.cajaApi.abierta().subscribe({next:c=>{this.caja.set(c);this.cajaConsultada.set(true);},error:()=>this.cajaConsultada.set(false)});this.estadisticaApi.diaria(fechaArgentina()).subscribe({next:d=>this.diario.set(d),error:()=>this.diario.set(null)});}
  cargar(){this.cargando.set(true);this.error.set('');forkJoin({productos:this.productosApi.listar(),categorias:this.categoriasApi.listar(),marcas:this.marcasApi.listar()}).subscribe({next:data=>{this.productos.set(data.productos);this.categorias.set(data.categorias.length);this.marcas.set(data.marcas.length);this.cargando.set(false);},error:e=>{this.error.set(mensajeApi(e));this.cargando.set(false);}});}
}
