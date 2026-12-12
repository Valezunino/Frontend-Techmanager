import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EstadisticaService } from '../../core/caja/estadistica.service';
import { EstadisticaDiaria, fechaArgentina, moneda } from '../../core/caja/caja.model';
import { mensajeApi } from '../../core/api/error';

@Component({selector:'app-estadisticas',standalone:true,imports:[FormsModule],templateUrl:'./estadisticas.component.html',styleUrl:'./estadisticas.component.css'})
export class EstadisticasComponent implements OnInit {
  private readonly api = inject(EstadisticaService);
  readonly datos = signal<EstadisticaDiaria|null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly moneda = moneda;
  fecha = fechaArgentina();
  ngOnInit(){this.cargar();}
  cargar(){
    if(this.cargando())return;
    this.error.set('');this.datos.set(null);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(this.fecha)){this.error.set('Seleccioná una fecha.');return;}
    this.cargando.set(true);
    this.api.diaria(this.fecha).subscribe({next:d=>{this.datos.set(d);this.cargando.set(false);},error:e=>{this.error.set(mensajeApi(e));this.cargando.set(false);}});
  }
  porcentaje(total:number,base:number){return base>0?Math.min(100,Math.max(0,total/base*100)):0;}
}
