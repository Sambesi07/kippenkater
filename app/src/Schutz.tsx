import { Component, type ReactNode } from 'react';
import { Sichern } from './Sicherung.tsx';

/** Fängt Fehler der Oberfläche ab, damit niemand vor einem leeren Bildschirm sitzt */
export class Schutz extends Component<{ children: ReactNode }, { kaputt: boolean }> {
  state = { kaputt: false };
  static getDerivedStateFromError() { return { kaputt: true }; }
  render() {
    return this.state.kaputt ? <main className="kaputt"><img src="./posen/grimmig.webp" alt="" /><h1>Da ist was umgefallen.</h1><p>Deine Einträge sind noch da. Lade die App neu, dann geht es meist weiter.</p><button className="haupt" onClick={() => location.reload()}>App neu laden</button><Sichern /></main> : this.props.children;
  }
}
