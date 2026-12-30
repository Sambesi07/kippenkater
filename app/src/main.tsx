import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import './stil.css';
import { Start } from './Intro.tsx';
import { Schutz } from './Schutz.tsx';
import { offline } from './geraet.ts';
import './Installieren.tsx';

createRoot(document.getElementById('app')!).render(<Schutz><Start /></Schutz>);
if (import.meta.env.PROD) addEventListener('load', offline);
