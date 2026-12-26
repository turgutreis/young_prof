# Contributing – Team & AI-Agent Workflow

Willkommen im **Young Professionals EU** Repository! Damit mehrere Entwickler (und verschiedene AI-Agenten wie Antigravity, Cursor, Claude Code, Codex oder Copilot) sauber zusammenarbeiten können, gelten folgende Regeln:

## 1. Branch-Strategie

| Branch | Zweck | Deployment |
| :--- | :--- | :--- |
| `main` | Produktion (`young-professionals.eu`) | Vercel Production |
| `develop` | Integration / Test-Branch (**Source-Branch**) | Vercel Preview |
| `feat/<name>` | Neue Features | Abgezweigt von `develop` |
| `fix/<name>` | Bugfixes | Abgezweigt von `develop` |
| `refactor/<name>` | Code-Umbauten ohne Funktionsänderung | Abgezweigt von `develop` |
| `chore/<name>` | Doku, Konfiguration, Dependencies | Abgezweigt von `develop` |

> **Wichtig:** Niemals direkt auf `main` oder `develop` committen oder pushen.

## 2. Ablauf für neue Änderungen

```bash
# 1. Immer vom aktuellen develop starten
git checkout develop
git pull origin develop

# 2. Eigene Branch erstellen
git checkout -b feat/dein-feature-name

# 3. Entwickeln & Build prüfen
npm run build

# 4. Committen & pushen
git add -A
git commit -m "feat(bereich): kurze Beschreibung"
git push -u origin feat/dein-feature-name
```

Danach einen **Pull Request** mit Ziel-Branch **`develop`** auf GitHub öffnen.

## 3. Releases (`develop` → `main`)

Versionsnummern werden **nicht** in Feature-Branches geändert, sondern erst beim Release:
1. `develop` in `main` mergen.
2. Version in `package.json` und `nuxt.config.ts` (`runtimeConfig.public.appVersion`) gemeinsam erhöhen.
3. Commit `chore: bump version to vX.Y.Z` + Tag `vX.Y.Z` erstellen.
4. `develop` per Fast-Forward mit `main` synchronisieren.

## 4. Regeln für AI-Agenten

Alle verbindlichen Regeln für AI-Coding-Agenten stehen in [AGENTS.md](./AGENTS.md) (mit Verweis in [CLAUDE.md](./CLAUDE.md)). Die meisten modernen AI-Tools lesen diese Dateien automatisch.

## 5. Sicherheit & Konventionen

- Keine Passwörter, API-Keys oder Tokens in Code, Configs oder `localStorage` speichern.
- Secrets gehören nur in `.env` (lokal) bzw. in die Vercel Environment Variables.
- Alle sichtbaren UI-Texte der Website bleiben auf **Türkisch**.
