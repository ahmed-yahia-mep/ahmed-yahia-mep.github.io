// Product logos for the Toolbox band, one per program.
// Each entry carries a variant for the dark theme and one for the light theme, because a
// few of these marks are dark-on-transparent (or white) and would vanish on one background.
import revit from './logos/revit.png';
import autocad from './logos/autocad.png';
import navisworks from './logos/navisworks.png';
import hap from './logos/hap.png';
import ductsizer from './logos/ductsizer.png';
import pipesizer from './logos/pipesizer.png';
import elite from './logos/elite.png';
import enscapeLight from './logos/enscape-light.svg';
import enscapeDark from './logos/enscape-dark.svg';
import solidworks from './logos/solidworks.svg';
import ansysLight from './logos/ansys-light.svg';
import ansysDark from './logos/ansys-dark.svg';
import matlab from './logos/matlab.png';
import photoshop from './logos/photoshop.svg';
import excel from './logos/excel.svg';

export type ToolLogo = { light: string; dark: string; flipInLight?: boolean; boostInDark?: boolean };

export const toolLogos: Record<string, ToolLogo> = {
    Revit: { light: revit, dark: revit },
    AutoCAD: { light: autocad, dark: autocad },
    Navisworks: { light: navisworks, dark: navisworks },
    HAP: { light: hap, dark: hap },
    'Duct Sizer': { light: ductsizer, dark: ductsizer },
    'Pipe Sizer': { light: pipesizer, dark: pipesizer },
    // Elite's wordmark is a deep blue, so it gets a small lift on the near-black background.
    Elite: { light: elite, dark: elite, boostInDark: true },
    Enscape: { light: enscapeLight, dark: enscapeDark },
    SolidWorks: { light: solidworks, dark: solidworks },
    'ANSYS Fluent': { light: ansysLight, dark: ansysDark },
    MATLAB: { light: matlab, dark: matlab },
    Photoshop: { light: photoshop, dark: photoshop },
    Excel: { light: excel, dark: excel },
};
