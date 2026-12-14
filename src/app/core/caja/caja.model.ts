export type TipoMovimientoCaja = 'INGRESO' | 'EGRESO';
export interface MovimientoCaja {
  id: number; usuario_id: number; fecha: string; tipo: TipoMovimientoCaja; monto: number; concepto: string;
}
export interface CajaListado {
  id: number; fecha_apertura: string; fecha_cierre: string | null;
  monto_inicial: number; efectivo_contado: number | null;
}
export interface CajaResumen extends CajaListado {
  usuario_apertura_id: number; usuario_cierre_id: number | null;
  ventas_efectivo: number; ventas_otros: number; total_ventas: number;
  ingresos: number; egresos: number; efectivo_esperado: number; diferencia: number | null;
  movimientos: MovimientoCaja[];
}
export interface EstadisticaDiaria {
  fecha: string; cantidad_ventas: number; total_vendido: number; ticket_promedio: number;
  ingresos: number; egresos: number;
  medios_pago: { medio_pago: string; cantidad_ventas: number; total: number }[];
  productos: { producto_id: number; nombre_producto: string; unidad_venta: string; cantidad: number; total: number }[];
}
export function moneda(valor: number): string {
  return Number(valor).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
}
export function montoValido(valor: number | null, permiteCero = true): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= (permiteCero ? 0 : 0.01)
    && valor <= 9999999999.99 && Math.abs(valor * 100 - Math.round(valor * 100)) < 0.001;
}
export function fechaArgentina(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const dato = (tipo: string) => partes.find(p => p.type === tipo)?.value ?? '';
  return `${dato('year')}-${dato('month')}-${dato('day')}`;
}

export type ResumenEstadistico = Pick<EstadisticaDiaria, 'cantidad_ventas' | 'total_vendido' | 'ticket_promedio' | 'ingresos' | 'egresos'>;
export interface EstadisticaPeriodo extends Omit<EstadisticaDiaria, 'fecha'> {
  desde: string;
  hasta: string;
  evolucion: { fecha: string; total: number }[];
  categorias: { categoria_id: number; categoria: string; total: number }[];
  anterior: ResumenEstadistico;
}
