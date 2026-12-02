import { describe, it, expect } from 'vitest';
import {
  bambuStudioLink,
  isAllowedModelFile,
  isValidModelUrl,
  modelSearchLinks,
  modelSite,
  safeFileName,
} from './models';

describe('modelos 3D', () => {
  it('reconoce el sitio del enlace', () => {
    expect(modelSite('https://makerworld.com/en/models/12345')).toBe('makerworld');
    expect(modelSite('https://cults3d.com/es/modelo-3d/arte/gato')).toBe('cults3d');
    expect(modelSite('https://www.printables.com/model/1')).toBe('printables');
    expect(modelSite('https://example.com/x')).toBe('otro');
    expect(modelSite('no es url')).toBe('otro');
  });

  it('valida enlaces y archivos', () => {
    expect(isValidModelUrl('https://makerworld.com/en/models/1')).toBe(true);
    expect(isValidModelUrl('javascript:alert(1)')).toBe(false);
    expect(isAllowedModelFile('Gato Mármol.3MF')).toBe(true);
    expect(isAllowedModelFile('foto.jpg')).toBe(false);
  });

  it('genera nombres de archivo seguros', () => {
    expect(safeFileName('Gato de Mármol (v2).3mf')).toBe('Gato-de-Marmol-v2.3mf');
    expect(safeFileName('../../x.stl')).toBe('x.stl');
  });

  it('arma las búsquedas y el enlace a Bambu Studio', () => {
    const links = modelSearchLinks('Venus de Milo');
    expect(links[0].url).toBe('https://makerworld.com/en/search/models?keyword=Venus%20de%20Milo');
    expect(links.map((l) => l.label)).toEqual(['MakerWorld', 'Cults3D', 'Printables']);
    expect(bambuStudioLink('https://x.supabase.co/a b.3mf?token=1&x=2')).toBe(
      'bambustudio://open?file=https%3A%2F%2Fx.supabase.co%2Fa%20b.3mf%3Ftoken%3D1%26x%3D2'
    );
  });
});
