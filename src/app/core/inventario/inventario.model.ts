export interface Categoria { id: number; nombre: string; }
export interface Marca { id: number; nombre: string; }
export type UnidadVenta = 'UNIDAD' | 'KG';
export interface Producto {
  id: number;
  nombre: string;
  descripcion: string | null;
  precioCompra: number;
  precioVenta: number;
  stock: number;
  unidadVenta: UnidadVenta;
  stockMinimo: number;
  imagenUrl: string | null;
  categoria: Categoria;
  marca: Marca;
  activo: boolean;
}
export interface ProductoGuardar {
  nombre: string;
  descripcion: string;
  precioCompra: number;
  precioVenta: number;
  stock: number;
  unidadVenta: UnidadVenta;
  stockMinimo: number;
  imagenUrl: string | null;
  categoria: { id: number };
  marca: { id: number };
  activo: boolean;
}
export function cantidadValida(valor: number, unidad: UnidadVenta, permiteCero = false): boolean {
  if (!Number.isFinite(valor) || valor < 0 || (!permiteCero && valor === 0) || valor > 999999999.999) return false;
  return unidad === 'UNIDAD' ? Number.isInteger(valor) : Math.abs(valor * 1000 - Math.round(valor * 1000)) < 0.0001;
}
export function unidadTexto(unidad: UnidadVenta): string { return unidad === 'KG' ? 'kg' : 'u.'; }
export function importe(valor: number): string {
  return Number(valor).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
}
export function urlImagenValida(valor: string): boolean {
  if (!valor.trim()) return true;
  if (valor.startsWith('data:image/jpeg;base64,')) {
    const base64 = valor.slice(23);
    return base64.length > 0 && base64.length <= 400000 && base64.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(base64);
  }
  try { const url = new URL(valor.trim()); return valor.trim().length <= 2048 && ['http:', 'https:'].includes(url.protocol) && !!url.hostname; }
  catch { return false; }
}
