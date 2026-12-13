import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { ProductoService, CategoriaService, MarcaService } from '../../core/inventario/inventario.service';
import { Categoria, Marca, ProductoGuardar, UnidadVenta, cantidadValida, urlImagenValida } from '../../core/inventario/inventario.model';
import { mensajeApi } from '../../core/api/error';

@Component({ selector: 'app-producto-formulario', standalone: true, imports: [FormsModule, RouterLink], templateUrl: './producto-formulario.component.html' })
export class ProductoFormularioComponent implements OnInit {
  private readonly productos = inject(ProductoService);
  private readonly categoriasApi = inject(CategoriaService);
  private readonly marcasApi = inject(MarcaService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly listo = signal(false);
  readonly categorias = signal<Categoria[]>([]);
  readonly marcas = signal<Marca[]>([]);
  readonly id = signal<number | null>(null);
  nombre = ''; descripcion = ''; precioCompra = 0; precioVenta = 0; stock = 0;
  stockMinimo = 0; unidadVenta: UnidadVenta = 'UNIDAD'; imagenUrl = '';
  categoriaId = 0; marcaId = 0; activo = true;
  fotoError = false;
  readonly procesandoFoto=signal(false); readonly mensajeFoto=signal('');
  async seleccionarFoto(event:Event) {
    const input=event.target as HTMLInputElement; const archivo=input.files?.[0]; input.value='';
    if(!archivo || this.guardando() || this.procesandoFoto())return;
    this.mensajeFoto.set('');
    if(!['image/jpeg','image/png','image/webp'].includes(archivo.type)||archivo.size>10*1024*1024){this.mensajeFoto.set('Elegí JPG, PNG o WebP de hasta 10 MB.');return;}
    this.procesandoFoto.set(true); const url=URL.createObjectURL(archivo);
    try{const img=new Image();img.src=url;await img.decode();
      if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>60000000)throw new Error();
      const escala=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(img.naturalWidth*escala));c.height=Math.max(1,Math.round(img.naturalHeight*escala));
      const ctx=c.getContext('2d');if(!ctx)throw new Error();ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
      let foto=c.toDataURL('image/jpeg',0.8);for(const q of [0.65,0.5,0.35,0.2]){if(urlImagenValida(foto))break;foto=c.toDataURL('image/jpeg',q);}
      if(!foto.startsWith('data:image/jpeg;base64,')||!urlImagenValida(foto))throw new Error();this.imagenUrl=foto;this.fotoError=false;
    }catch{this.mensajeFoto.set('No se pudo preparar la fotografía. Probá con otra.');}finally{URL.revokeObjectURL(url);this.procesandoFoto.set(false);}
  }
  quitarFoto(){this.imagenUrl='';this.fotoError=false;this.mensajeFoto.set('');}

  ngOnInit() {
    const valor = Number(this.route.snapshot.paramMap.get('id'));
    if (valor > 0 && Number.isInteger(valor)) this.id.set(valor);
    forkJoin({ categorias: this.categoriasApi.listar(), marcas: this.marcasApi.listar(),
      producto: this.id() !== null ? this.productos.buscar(this.id()!) : of(null) }).subscribe({
      next: datos => {
        this.categorias.set(datos.categorias); this.marcas.set(datos.marcas);
        this.categoriaId = datos.producto?.categoria?.id ?? datos.categorias[0]?.id ?? 0;
        this.marcaId = datos.producto?.marca?.id ?? datos.marcas[0]?.id ?? 0;
        if (datos.producto) {
          const p = datos.producto;
          this.nombre = p.nombre; this.descripcion = p.descripcion ?? '';
          this.precioCompra = p.precioCompra; this.precioVenta = p.precioVenta;
          this.stock = Number(p.stock); this.activo = p.activo;
          this.stockMinimo = Number(p.stockMinimo ?? 0); this.unidadVenta = p.unidadVenta ?? 'UNIDAD';
          this.imagenUrl = p.imagenUrl ?? '';
        }
        this.listo.set(true); this.cargando.set(false);
      },
      error: e => { this.error.set(mensajeApi(e)); this.cargando.set(false); }
    });
  }
  imagenVisible() { return this.imagenUrl.trim() && urlImagenValida(this.imagenUrl) && !this.fotoError; }
  guardar() {
    if (this.guardando() || this.procesandoFoto() || !this.listo()) return;
    this.error.set('');
    if (!this.nombre.trim() || !this.categoriaId || !this.marcaId) { this.error.set('Completá el nombre, la categoría y la marca.'); return; }
    if (!cantidadValida(this.stock, this.unidadVenta, true) || !cantidadValida(this.stockMinimo, this.unidadVenta, true) ||
        ![this.precioCompra, this.precioVenta].every(p => Number.isFinite(p) && p >= 0 && p <= 99999999.99 && Math.abs(p * 100 - Math.round(p * 100)) < 0.0001)) {
      this.error.set('Revisá los precios y las cantidades. Los kilos admiten hasta tres decimales.'); return;
    }
    if (!urlImagenValida(this.imagenUrl)) { this.error.set('Seleccioná una fotografía válida o quitá la foto.'); return; }
    const data: ProductoGuardar = { nombre: this.nombre.trim(), descripcion: this.descripcion.trim(), precioCompra: this.precioCompra,
      precioVenta: this.precioVenta, stock: this.stock, stockMinimo: this.stockMinimo, unidadVenta: this.unidadVenta,
      imagenUrl: this.imagenUrl.trim() || null, categoria: { id: this.categoriaId }, marca: { id: this.marcaId }, activo: this.activo };
    this.guardando.set(true);
    const peticion = this.id() === null ? this.productos.crear(data) : this.productos.actualizar(this.id()!, data);
    peticion.subscribe({ next: () => { this.guardando.set(false); this.router.navigateByUrl('/productos'); },
      error: e => { this.guardando.set(false); this.error.set(mensajeApi(e)); } });
  }
}
