# ⚽ GioScout 01/02

<p align="center">
  <img src="https://img.shields.io/badge/version-v0.6.0-00fc90?style=flat-square" alt="Version">
</p>

<p align="center">
  <a href="#-gioscout-0102---english">🇬🇧 English</a> •
  <a href="#-gioscout-0102---italiano">🇮🇹 Italiano</a> •  
  <a href="https://paypal.me/dibellogiovanni">☕ Donate / Supporta </a>
</p>

---

## 🇬🇧 GioScout 01/02 - English

> **GioScout 01/02** is an advanced userscript for the retro management game **Boss 01/02**. It analyzes `.gz` save files directly from the browser's OPFS and reads live game memory to provide professional scouting tools, role fit ratings, true potential estimation, mentality analysis, and Best XI tactical suggestions.

### 🌟 Key Features

- **📂 Save File Parsing & Live Sync**: Extracts `.gz` save files from browser OPFS and connects live to running game memory (`window.GAME`).
- **📊 Best Role ★ & Potential**: role ratings across 11 roles, plus an estimated potential based on CA/PA, age, Determination, Professionalism and Natural Fitness (potential is shown when "Hide CA and PA" is off).
- **🧠 MENT Index**: a 0–100% score for consistency, big matches and injury resistance.
- **🎯 Advanced Filters & Presets**: Filter by Age, CA, PA, Price, Wage, Contract, Release Clauses, and save up to 4 quick presets to `localStorage`.
- **📋 Best XI**: reads your own tactic (or a standard formation) and suggests starters and backups.
- **🎮 1-Click In-Game Profile**: Clicking any player in GioScout opens their official profile directly inside the game.
- **🌍 Dual Language & Currencies**: Native support for English and Italian, with live conversion between Euro (€) and British Pound (£).
- **🚩 Nationality**: sortable column and filter (same nation, foreigners, EU, non-EU or specific countries), including historical nations.
- **🔄 Loans & Squads**: loaned players appear in My Team, with (R) for reserves and (P) for youth teams.
- **🙈 Scouting Modes**: hide CA and PA, and rate only the roles a player can cover (both on by default).
- **👔 Staff Scout**: search coaches, scouts, physios and managers, with attributes, role ratings and an estimated interest filter.
- **📥 Import from Game**: bring the game's own search results into GioScout, for players and staff, then filter them further.

## What's new 0.6.0

- **Import from game**: use the game's exact search results, including its own "interested" filter.
- **Cleaner toolbar**: buttons are now split into two rows.
- **Ages fixed**: calculated from the exact date of birth.

[Full changelog](CHANGELOG.md#english)

### 💻 Installation (1-Click)

- Install the **Violentmonkey** or **Tampermonkey** extension in your browser.
- On **Chrome/Edge**: in the extension's details, enable **Allow user scripts** (if this option is missing, enable **Developer mode** on the extensions page).
- 👉 [Click here to install GioScout 01/02](https://raw.githubusercontent.com/giovannidibello/gioscout-release/main/gioscout.user.js) and confirm the installation. You will also receive automatic updates.
- Open Boss 01/02 (if it was already open, reload the page) and **load your save game**.
- Click the **GioScout** button in the sidebar, or press **Alt + G**.

### ☕ Support the project

If you find **GioScout 01/02** useful and want to buy the developer a coffee:
👉 **[Donate via PayPal](https://paypal.me/dibellogiovanni)**

---

## 🇮🇹 GioScout 01/02 - Italiano

> **GioScout 01/02** è uno userscript avanzato per il gioco manageriale retro **Boss 01/02**. Analizza direttamente i salvataggi `.gz` del browser (OPFS) e la memoria del gioco aperto per offrire strumenti di scouting professionale, calcolo delle percentuali di ruolo, stima del potenziale reale, analisi della mentalità e suggerimenti tattici per la Top 11.

### 🌟 Caratteristiche Principali

- **📂 Lettura Salvataggi & Live Sync**: Estrae i salvataggi `.gz` dall'OPFS del browser e si collega in tempo reale alla memoria di gioco (`window.GAME`).
- **📊 Ruolo Top ★ & Potenziale**: valutazioni su 11 ruoli, oltre a un potenziale stimato basato su CA/PA (abilità attuale/potenziale), età, Determinazione, Professionalità e Forma naturale (il potenziale viene visualizzato quando l'opzione "Nascondi CA e PA" è disattivata).
- **🧠 Indice MENT**: un punteggio da 0 a 100% che indica costanza, rendimento nelle partite importanti e resistenza agli infortuni.
- **🎯 Filtri Avanzati & Preset**: Filtra per Età, CA, PA, Prezzo, Stipendio, Contratto, Clausole e salva fino a 4 preset rapidi in `localStorage`.
- **📋 Miglior undici**: analizza la tua tattica (o un modulo standard) e suggerisce i titolari e le riserve.
- **🎮 Navigazione In-Game 1-Click**: Cliccando su un giocatore si apre direttamente la sua scheda ufficiale all'interno del gioco.
- **🌍 Bilingue & Valute**: Supporto nativo per Italiano ed Inglese, con conversione dinamica tra Euro (€) e Sterlina (£).
- **🚩 Nazionalità**: colonna ordinabile e filtro (connazionali, stranieri, UE, extra UE o singole nazioni), comprese le nazioni storiche.
- **🔄 Prestiti e rose**: i giocatori in prestito compaiono in La Mia Squadra, con (R) per le riserve e (P) per la primavera.
- **🙈 Modalità di scouting**: nascondi CA e PA e valuta solo i ruoli che il giocatore sa coprire (attive di base).
- **👔 Scout Staff**: cerca preparatori, osservatori, fisioterapisti e allenatori, con attributi, voti per ruolo e filtro interesse (stima).
- **📥 Importa dal gioco**: porta nello scout i risultati della ricerca del gioco, per giocatori e staff, e filtrali ulteriormente.

## Novità 0.6.0

- **Importa dal gioco**: usa i risultati esatti della ricerca del gioco, compreso il suo filtro "interessato".
- **Barra più ordinata**: i pulsanti sono ora su due righe.
- **Età corrette**: calcolate dalla data di nascita precisa.

[Tutte le novità](CHANGELOG.md#italiano)

### 💻 Installazione (1-Click)

- Installa l'estensione **Violentmonkey** o **Tampermonkey** nel tuo browser.
- Su **Chrome/Edge**: nei dettagli dell'estensione attiva **Consenti script utente** (se non c'è, attiva la **Modalità sviluppatore** nella pagina delle estensioni).
- 👉 [Clicca qui per installare GioScout 01/02](https://raw.githubusercontent.com/giovannidibello/gioscout-release/main/gioscout.user.js) e conferma l'installazione. Riceverai anche gli aggiornamenti automatici.
- Apri Boss 01/02 (se era già aperto, ricarica la pagina) e **carica la tua partita**.
- Clicca il pulsante **GioScout** nella barra laterale, oppure premi **Alt + G**.

### ☕ Supporta il progetto

Se trovi utile **GioScout 01/02** e vuoi offrire un caffè allo sviluppatore:
👉 **[Fai una donazione su PayPal](https://paypal.me/dibellogiovanni)**
