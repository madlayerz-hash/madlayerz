import { describe, it, expect } from 'vitest';
import { STAGES, isOpenStage, isStage, nextStage, stageInfo, OPEN_STAGES } from './stages';

describe('fases de producción', () => {
  it('siguen el orden acordado', () => {
    expect(STAGES.map((s) => s.label)).toEqual([
      'Nuevo',
      'Buscando modelo',
      'Viendo color',
      'Imprimiendo',
      'Mano de obra',
      'Terminado',
      'Entregado',
    ]);
  });

  it('nextStage avanza una fase y se detiene al final', () => {
    expect(nextStage('nuevo')).toBe('buscando_modelo');
    expect(nextStage('mano_de_obra')).toBe('terminado');
    expect(nextStage('entregado')).toBeNull();
    expect(nextStage('cancelado')).toBeNull();
  });

  it('sólo entregado y cancelado se consideran cerrados', () => {
    expect(isOpenStage('terminado')).toBe(true);
    expect(isOpenStage('entregado')).toBe(false);
    expect(isOpenStage('cancelado')).toBe(false);
    expect(OPEN_STAGES).not.toContain('entregado');
  });

  it('valida fases y entrega etiquetas', () => {
    expect(isStage('imprimiendo')).toBe(true);
    expect(isStage('volando')).toBe(false);
    expect(stageInfo('viendo_color').label).toBe('Viendo color');
    expect(stageInfo('cancelado').label).toBe('Cancelado');
  });
});
