import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EstadisticaService } from '../../core/caja/estadistica.service';
import { EstadisticaPeriodo, fechaArgentina, moneda } from '../../core/caja/caja.model';
import { mensajeApi } from '../../core/api/error';

type Periodo = 1 | 7 | 15 | 30 | 'personalizado';
const fechaMenos = (fecha: string, dias: number): string => {
  const d = new Date(fecha + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0,10);
};
const fechaValida = (f: string) => /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(Date.parse(f)) && new Date(f).toISOString().slice(0,10) === f;
const diasEntre = (a: string, b: string) => Math.round((Date.parse(b)-Date.parse(a))/86400000)+1;
const COLORES = ['#126239','#80cf91','#469c60','#b2d9b8','#759c88'];
const MEDIOS = ['EFECTIVO','TRANSFERENCIA','DEBITO','CREDITO','QR'];

@Component({selector:'app-estadisticas',standalone:true,imports:[FormsModule],templateUrl:'./estadisticas.component.html',styleUrl:'./estadisticas.component.css'})
export class EstadisticasComponent implements OnInit {
  private readonly api = inject(EstadisticaService);
  readonly datos = signal<EstadisticaPeriodo|null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly moneda = moneda;
  readonly hoy = fechaArgentina();
  readonly opciones: {valor: Periodo; texto: string}[] = [{valor:1,texto:'Hoy'},{valor:7,texto:'7 días'},{valor:15,texto:'15 días'},{valor:30,texto:'30 días'}];
  periodo: Periodo = 7;
  desde = fechaMenos(this.hoy,6);
  hasta = this.hoy;
  readonly serie = computed(() => {
    const d = this.datos();
    if (!d) return [];
    const porFecha = new Map(d.evolucion.map(v => [v.fecha, Number(v.total)]));
    const n = diasEntre(d.desde,d.hasta);
    return Array.from({length:n},(_,i)=> {
      const fecha = fechaMenos(d.hasta,n-1-i);
      return {fecha,total:porFecha.get(fecha) ?? 0};
    });
  });
  readonly maximo = computed(()=> {
    const max = Math.max(0,...this.serie().map(v=>v.total));
    if (!max) return 100;
    const escala = 10 ** Math.floor(Math.log10(max));
    const paso = escala / 2;
    return Math.ceil(max / paso) * paso;
  });
  readonly puntos = computed(()=>this.serie().map((v,i,a)=>({...v,x:a.length===1?330:76+i*536/(a.length-1),y:214-184*v.total/this.maximo()})));
  readonly linea = computed(()=>this.puntos().map(p=>p.x+','+p.y).join(' '));
  readonly area = computed(()=>{
    const p=this.puntos();
    return p.length>1 ? p[0].x+',214 '+this.linea()+' '+p[p.length-1].x+',214' : '';
  });
  readonly medios = computed(()=>{
    const d=this.datos();
    if(!d)return [];
    const lista = [...MEDIOS,...d.medios_pago.map(m=>m.medio_pago).filter(m=>!MEDIOS.includes(m))];
    return lista.map((medio,i)=>{
      const m=d.medios_pago.find(v=>v.medio_pago===medio);
      return {medio, nombre:({EFECTIVO:'Efectivo',TRANSFERENCIA:'Transferencia',DEBITO:'Débito',CREDITO:'Crédito',QR:'QR'} as Record<string,string>)[medio]??medio,total:Number(m?.total??0),cantidad:m?.cantidad_ventas??0,color:COLORES[i%COLORES.length]};
    });
  });
  readonly dona = computed(()=>{
    const total=this.medios().reduce((s,m)=>s+m.total,0);
    if(!total)return '#e7eee9';
    let cursor=0;
    const segmentos=this.medios().filter(m=>m.total>0).map(m=>{
      const inicio=cursor;cursor+=m.total/total*100;
      return m.color+' '+inicio+'% '+cursor+'%';
    });
    return 'conic-gradient('+segmentos.join(',')+')';
  });
  readonly tarjetas = computed(()=>{
    const d=this.datos();if(!d)return [];
    const a=d.anterior;
    return [
      {titulo:'Total vendido',valor:this.moneda(d.total_vendido),actual:Number(d.total_vendido),anterior:Number(a.total_vendido),icono:'dinero',clase:'total'},
      {titulo:'Ventas realizadas',valor:String(d.cantidad_ventas),actual:Number(d.cantidad_ventas),anterior:Number(a.cantidad_ventas),icono:'carrito',clase:''},
      {titulo:'Ticket promedio',valor:this.moneda(d.ticket_promedio),actual:Number(d.ticket_promedio),anterior:Number(a.ticket_promedio),icono:'ticket',clase:''},
      {titulo:'Movimientos netos',valor:this.moneda(d.ingresos-d.egresos),actual:d.ingresos-d.egresos,anterior:a.ingresos-a.egresos,icono:'movimiento',clase:d.ingresos-d.egresos<0?'negativo':''}
    ];
  });
  ngOnInit(){this.cargar();}
  seleccionar(valor:Periodo){
    if(this.cargando())return;
    this.periodo=valor;
    if(valor!=='personalizado'){
      this.hasta=this.hoy;
      this.desde=fechaMenos(this.hoy,valor-1);
      this.cargar();
    }
  }
  cargar(){
    if(this.cargando())return;
    this.error.set('');
    if(!fechaValida(this.desde)||!fechaValida(this.hasta)||this.desde>this.hasta||this.hasta>this.hoy||diasEntre(this.desde,this.hasta)>30){
      this.error.set('Elegí un rango válido de hasta 30 días, sin fechas futuras.');return;
    }
    this.cargando.set(true);
    this.datos.set(null);
    this.api.periodo(this.desde,this.hasta).subscribe({next:d=>{this.datos.set(d);this.cargando.set(false);},error:e=>{this.error.set(mensajeApi(e));this.cargando.set(false);}});
  }
  porcentaje(total:number,base:number){return base>0?Math.min(100,Math.max(0,Number(total)/Number(base)*100)):0;}
  variacion(actual:number,anterior:number):number|null{return anterior===0?null:(actual-anterior)/Math.abs(anterior)*100;}
  fechaCorta(f:string){return new Date(f+'T12:00:00Z').toLocaleDateString('es-AR',{day:'2-digit',month:'short',timeZone:'UTC'}).replace('.','');}
  fechaCompleta(f:string){return f.split('-').reverse().join('/');}
  mostrarEtiqueta(i:number,n:number){return n<=7||i===0||i===n-1||i%Math.ceil(n/6)===0&&i<n-2;}
  cantidad(n:number){return Number(n).toLocaleString('es-AR',{maximumFractionDigits:3});}
  porcentajeTexto(n:number){return n.toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1})+' %';}
  importeEje(n:number){return '$ '+n.toLocaleString('es-AR',{maximumFractionDigits:0});}
}
