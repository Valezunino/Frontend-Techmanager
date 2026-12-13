import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { forkJoin, of, catchError } from 'rxjs';
import { ProductoService } from '../../core/inventario/inventario.service';
import { Producto, unidadTexto, importe } from '../../core/inventario/inventario.model';
import { CajaService } from '../../core/caja/caja.service';
import { EstadisticaService } from '../../core/caja/estadistica.service';
import { CajaResumen, EstadisticaDiaria, fechaArgentina } from '../../core/caja/caja.model';
import { Venta, VentaService } from '../../core/inventario/venta.service';
import { AuthService } from '../../core/auth/auth.service';
import { mensajeApi } from '../../core/api/error';
@Component({selector:'app-dashboard',standalone:true,imports:[RouterLink,DatePipe],templateUrl:'./dashboard.component.html',styleUrl:'./dashboard.component.css'})
export class DashboardComponent implements OnInit {
 private readonly productosApi=inject(ProductoService); private readonly cajaApi=inject(CajaService); private readonly estadisticaApi=inject(EstadisticaService); private readonly ventasApi=inject(VentaService);
 readonly auth=inject(AuthService); readonly hoy=fechaArgentina(); readonly importe=importe; readonly unidadTexto=unidadTexto;
 readonly fotosFallidas=signal<number[]>([]); readonly productos=signal<Producto[]|null>(null); readonly caja=signal<CajaResumen|null>(null); readonly cajaConsultada=signal(false); readonly diario=signal<EstadisticaDiaria|null>(null); readonly ventas=signal<Venta[]|null>(null); readonly semana=signal<(EstadisticaDiaria|null)[]>([]); readonly error=signal(''); readonly cargando=signal(true);
 readonly alertas=computed(()=>this.productos()?.filter(p=>p.activo && p.stock<=p.stockMinimo)??[]);
 readonly vendidos=computed(()=>[...(this.diario()?.productos??[])].sort((a,b)=>b.total-a.total).slice(0,4));
 readonly ultimas=computed(()=>this.ventas()?.filter(v=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(v.fecha))===this.hoy).slice(0,5)??[]);
 readonly fechas=Array.from({length:7},(_,i)=>{const d=new Date(this.hoy+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-6+i);return d.toISOString().slice(0,10);});
 readonly maximo=computed(()=>Math.max(1,...this.semana().map(d=>Number(d?.total_vendido??0)))*1.1);
 readonly puntos=computed(()=>this.semana().map((d,i)=>({x:46+i*77,y:175-145*Number(d?.total_vendido??0)/this.maximo(),val:d?.total_vendido??null})));
 readonly linea=computed(()=>this.puntos().map(p=>`${p.x},${p.y}`).join(' '));
 readonly area=computed(()=>this.puntos().length?`46,175 ${this.linea()} 508,175`:'');
 readonly semanaCompleta=computed(()=>this.semana().length===7&&this.semana().every(d=>d!==null));
 fechaLabel(d:string){return new Date(d+'T12:00:00Z').toLocaleDateString('es-AR',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'UTC'});}
 foto(id:number){return this.fotosFallidas().includes(id)?null:this.productos()?.find(p=>p.id===id)?.imagenUrl??null;}
 fotoFallida(id:number){this.fotosFallidas.update(ids=>ids.includes(id)?ids:[...ids,id]);}
 ngOnInit(){this.cargar();}
 cargar(){this.error.set('');this.fotosFallidas.set([]);this.cargando.set(true);this.productosApi.listar().subscribe({next:p=>{this.productos.set(p);this.cargando.set(false)},error:e=>{this.productos.set(null);this.error.set(mensajeApi(e));this.cargando.set(false)}});this.cajaApi.abierta().subscribe({next:c=>{this.caja.set(c);this.cajaConsultada.set(true)},error:()=>this.cajaConsultada.set(false)});this.ventasApi.listar().subscribe({next:v=>this.ventas.set(v),error:()=>this.ventas.set(null)});forkJoin(this.fechas.map(f=>this.estadisticaApi.diaria(f).pipe(catchError(()=>of(null))))).subscribe(d=>{this.semana.set(d);this.diario.set(d[6]??null)});}
}
