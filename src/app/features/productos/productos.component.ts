import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductoService } from '../../core/inventario/inventario.service';
import { Producto, importe, unidadTexto } from '../../core/inventario/inventario.model';
import { mensajeApi } from '../../core/api/error';

@Component({ selector: 'app-productos', standalone: true, imports: [RouterLink, FormsModule], templateUrl: './productos.component.html' })
export class ProductosComponent implements OnInit {
  private readonly api = inject(ProductoService);
  readonly productos = signal<Producto[]>([]);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly exito = signal('');
  readonly busqueda = signal('');
  readonly filtro = signal('todos');
  readonly fotosFallidas = signal<number[]>([]);
  readonly importe = importe;
  readonly unidadTexto = unidadTexto;
  readonly categoriaFiltro=signal(0); readonly marcaFiltro=signal(0);
  readonly categorias=computed(()=>Array.from(new Map(this.productos().map(p=>[p.categoria.id,p.categoria])).values()));
  readonly marcas=computed(()=>Array.from(new Map(this.productos().map(p=>[p.marca.id,p.marca])).values()));
  readonly bajo=computed(()=>this.productos().filter(p=>p.activo && p.stock<=p.stockMinimo).length);
  readonly valor=computed(()=>this.productos().reduce((s,p)=>s+p.stock*p.precioCompra,0));
  readonly filtrados = computed(() => this.productos().filter(p => {
    const q = this.busqueda().trim().toLocaleLowerCase();
    const texto = `${p.nombre} ${p.marca?.nombre ?? ''} ${p.categoria?.nombre ?? ''}`.toLocaleLowerCase();
    return (!this.categoriaFiltro() || p.categoria.id===this.categoriaFiltro()) && (!this.marcaFiltro() || p.marca.id===this.marcaFiltro()) && (!q || texto.includes(q)) && (this.filtro() === 'todos' || (this.filtro() === 'sin-stock' && p.stock === 0) || (this.filtro() === 'bajo' && p.stock > 0 && p.stock <= p.stockMinimo) || (this.filtro() === 'activos' && p.activo));
  }));
  ngOnInit() { this.cargar(); }
  cargar() {
    this.cargando.set(true); this.error.set(''); this.fotosFallidas.set([]);
    this.api.listar().subscribe({ next: productos => { this.productos.set(productos); this.cargando.set(false); },
      error: e => { this.error.set(mensajeApi(e)); this.cargando.set(false); } });
  }
  estado(p: Producto) { return !p.activo ? 'Inactivo' : p.stock === 0 ? 'Sin stock' : p.stock <= p.stockMinimo ? 'Stock bajo' : 'Disponible'; }
  fotoFallida(id: number) { this.fotosFallidas.update(ids => [...ids, id]); }
  eliminar(p: Producto) {
    if (!confirm(`¿Eliminar ${p.nombre}? Si tiene ventas o movimientos registrados, desactivalo en lugar de eliminarlo.`)) return;
    this.api.eliminar(p.id).subscribe({ next: () => { this.exito.set(`Se eliminó ${p.nombre}.`); this.cargar(); }, error: e => this.error.set(mensajeApi(e)) });
  }
}
