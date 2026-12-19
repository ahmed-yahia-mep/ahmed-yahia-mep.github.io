// Product marks for the Toolbox band, drawn from each program's own logo and rendered in a
// single ink: white on the dark theme, flipped to near-black on the light theme. One uniform
// monochrome set, so thirteen borrowed brand colours do not fight each other in the row.
import revit from './logos/mono/revit.png';
import autocad from './logos/mono/autocad.png';
import navisworks from './logos/mono/navisworks.png';
import hap from './logos/mono/hap.png';
import ductsizer from './logos/mono/ductsizer.png';
import pipesizer from './logos/mono/pipesizer.png';
import elite from './logos/mono/elite.png';
import enscape from './logos/mono/enscape.png';
import solidworks from './logos/mono/solidworks.png';
import ansys from './logos/mono/ansys.png';
import matlab from './logos/mono/matlab.png';
import photoshop from './logos/mono/photoshop.png';
import excel from './logos/mono/excel.png';

// 'mark' is a square-ish product icon, 'word' a wide wordmark. They are sized separately so
// the band reads as one weight instead of solid tiles next to thin lettering.
export type ToolLogo = {
    src: string;
    kind: 'mark' | 'word';
};

export const toolLogos: Record<string, ToolLogo> = {
    Revit: { src: revit, kind: 'mark' },
    AutoCAD: { src: autocad, kind: 'mark' },
    Navisworks: { src: navisworks, kind: 'mark' },
    HAP: { src: hap, kind: 'mark' },
    'Duct Sizer': { src: ductsizer, kind: 'mark' },
    'Pipe Sizer': { src: pipesizer, kind: 'mark' },
    Elite: { src: elite, kind: 'word' },
    Enscape: { src: enscape, kind: 'word' },
    SolidWorks: { src: solidworks, kind: 'word' },
    'ANSYS Fluent': { src: ansys, kind: 'word' },
    MATLAB: { src: matlab, kind: 'mark' },
    Photoshop: { src: photoshop, kind: 'mark' },
    Excel: { src: excel, kind: 'mark' },
};
