import {
  MESES_KEYS,
  type FilaAnexo,
  type FilaDetalle,
  type FilaResumen,
  type Proyecto,
} from '../schemas/proyecto';

function escalarMonto(
  valor: number | undefined,
  factor: number
): number | undefined {
  if (valor === undefined || valor === null || Number.isNaN(valor)) return valor;
  return valor * factor;
}

function escalarFilaResumen(fila: FilaResumen | undefined, factor: number): FilaResumen {
  return {
    ejActual: escalarMonto(fila?.ejActual, factor),
    ejSiguientes: escalarMonto(fila?.ejSiguientes, factor),
    previsto: escalarMonto(fila?.previsto, factor),
  };
}

function escalarMeses(
  meses: FilaDetalle['meses'] | undefined,
  factor: number
): FilaDetalle['meses'] {
  const next = { ...(meses ?? {}) };
  for (const mes of MESES_KEYS) {
    next[mes] = escalarMonto(meses?.[mes], factor);
  }
  return next;
}

function escalarFilaDetalle(fila: FilaDetalle | undefined, factor: number): FilaDetalle {
  return {
    label: fila?.label ?? '',
    meses: escalarMeses(fila?.meses, factor),
  };
}

function escalarFilaAnexo(fila: FilaAnexo, factor: number): FilaAnexo {
  return {
    ...fila,
    costoUnitario: escalarMonto(fila.costoUnitario, factor),
    meses: escalarMeses(fila.meses, factor),
    anioMas1: escalarMonto(fila.anioMas1, factor),
    anioMas2: escalarMonto(fila.anioMas2, factor),
  };
}

/**
 * En modo USD los montos se siguen guardando en millones de pesos.
 * Si cambia la cotización, hay que reescalar esos pesos para que el
 * importe en dólares ingresado por el usuario se mantenga.
 *
 * No toca el VAN: ese campo se guarda en la moneda de entrada, sin convertir.
 */
export function reescalarMontosPorCotizacion(
  proyecto: Proyecto,
  cotizacionAnterior: number,
  cotizacionNueva: number
): Proyecto {
  if (
    !Number.isFinite(cotizacionAnterior) ||
    !Number.isFinite(cotizacionNueva) ||
    cotizacionAnterior <= 0 ||
    cotizacionNueva <= 0 ||
    cotizacionAnterior === cotizacionNueva
  ) {
    return proyecto;
  }

  const factor = cotizacionNueva / cotizacionAnterior;
  const next = structuredClone(proyecto);
  const caratula = next.caratula;
  if (!caratula) return next;

  const resumen = caratula.resumenMontos;
  if (resumen) {
    resumen.ingresosAhorros = escalarFilaResumen(resumen.ingresosAhorros, factor);
    resumen.egresosActivables = escalarFilaResumen(resumen.egresosActivables, factor);
    resumen.otrosEgresosActivables = escalarFilaResumen(
      resumen.otrosEgresosActivables,
      factor
    );
    resumen.gastosNoActivables = escalarFilaResumen(resumen.gastosNoActivables, factor);
    resumen.gastosIncrementales = escalarFilaResumen(resumen.gastosIncrementales, factor);
  }

  const detalle = caratula.detalleInversion;
  if (detalle?.activable) {
    detalle.activable.hardware = escalarMonto(detalle.activable.hardware, factor);
    detalle.activable.software = escalarMonto(detalle.activable.software, factor);
    detalle.activable.bienesDeUso = escalarMonto(detalle.activable.bienesDeUso, factor);
    detalle.activable.otros = escalarMonto(detalle.activable.otros, factor);
  }
  if (detalle) {
    detalle.noActivable = (detalle.noActivable ?? []).map((item) => ({
      ...item,
      monto: escalarMonto(item.monto, factor),
    }));
    detalle.gastosIncrementales = (detalle.gastosIncrementales ?? []).map((item) => ({
      ...item,
      monto: escalarMonto(item.monto, factor),
    }));
  }

  const infoTI = caratula.infoTI;
  if (infoTI?.hardware) {
    infoTI.hardware.equipos = escalarMonto(infoTI.hardware.equipos, factor);
    infoTI.hardware.instalacion = escalarMonto(infoTI.hardware.instalacion, factor);
    infoTI.hardware.otros = escalarMonto(infoTI.hardware.otros, factor);
  }
  if (infoTI?.software) {
    infoTI.software.licencias = escalarMonto(infoTI.software.licencias, factor);
    infoTI.software.apoyoExterno = escalarMonto(infoTI.software.apoyoExterno, factor);
    infoTI.software.otros = escalarMonto(infoTI.software.otros, factor);
  }

  const mensual = next.detalleMensual;
  if (mensual?.inversion?.tecnologia) {
    const tec = mensual.inversion.tecnologia;
    tec.hardware = escalarFilaDetalle(tec.hardware, factor);
    tec.software = escalarFilaDetalle(tec.software, factor);
    tec.licencias = escalarFilaDetalle(tec.licencias, factor);
    tec.apoyoExterno = escalarFilaDetalle(tec.apoyoExterno, factor);
    tec.otros = escalarFilaDetalle(tec.otros, factor);
  }
  if (mensual?.inversion?.bienesUso) {
    mensual.inversion.bienesUso.fila1 = escalarFilaDetalle(
      mensual.inversion.bienesUso.fila1,
      factor
    );
    mensual.inversion.bienesUso.fila2 = escalarFilaDetalle(
      mensual.inversion.bienesUso.fila2,
      factor
    );
  }
  if (mensual?.inversion?.obras) {
    mensual.inversion.obras.fila1 = escalarFilaDetalle(mensual.inversion.obras.fila1, factor);
    mensual.inversion.obras.fila2 = escalarFilaDetalle(mensual.inversion.obras.fila2, factor);
  }
  if (mensual?.noActivable) {
    mensual.noActivable.capacitacion = escalarFilaDetalle(
      mensual.noActivable.capacitacion,
      factor
    );
    mensual.noActivable.movilidades = escalarFilaDetalle(
      mensual.noActivable.movilidades,
      factor
    );
    mensual.noActivable.refacciones = escalarFilaDetalle(
      mensual.noActivable.refacciones,
      factor
    );
    mensual.noActivable.otros = escalarFilaDetalle(mensual.noActivable.otros, factor);
  }
  if (mensual?.impacto) {
    mensual.impacto.ingresosIncrementales = escalarFilaDetalle(
      mensual.impacto.ingresosIncrementales,
      factor
    );
    mensual.impacto.ahorroGastos = escalarFilaDetalle(mensual.impacto.ahorroGastos, factor);
    mensual.impacto.gastosCorrientes = escalarFilaDetalle(
      mensual.impacto.gastosCorrientes,
      factor
    );
    mensual.impacto.amortizacion = escalarFilaDetalle(mensual.impacto.amortizacion, factor);
  }

  const anexos = next.anexosActivos;
  if (anexos) {
    for (const key of Object.keys(anexos) as Array<keyof typeof anexos>) {
      const seccion = anexos[key];
      if (!seccion?.filas) continue;
      seccion.filas = seccion.filas.map((fila) => escalarFilaAnexo(fila, factor));
    }
  }

  return next;
}

export function cotizacionValida(valor: number | null | undefined): valor is number {
  return typeof valor === 'number' && valor > 0 && Number.isFinite(valor);
}

/**
 * El VAN se guarda en la moneda de entrada, sin convertir a m$.
 * Al cambiar de moneda hay que pasar ese valor a la nueva unidad.
 *
 *   USD = (M$ × 1.000.000) / cotización
 */
export function convertirVanPorCambioMoneda(
  van: number | undefined,
  desde: 'pesos' | 'usd',
  hacia: 'pesos' | 'usd',
  cotizacion: number
): number | undefined {
  if (van === undefined || van === null || Number.isNaN(van)) return van;
  if (desde === hacia || !cotizacionValida(cotizacion)) return van;
  if (desde === 'pesos' && hacia === 'usd') {
    return parseFloat(((van * 1_000_000) / cotizacion).toFixed(2));
  }
  return parseFloat(((van * cotizacion) / 1_000_000).toFixed(6));
}
