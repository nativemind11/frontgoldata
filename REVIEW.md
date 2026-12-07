# REVIEW — machine-drafted languages

German (de), French (fr), Greek (el) and European Portuguese (pt-PT) in `js/i18n/` were written by Claude, not by a native speaker. Have one native speaker per language read them before real use, especially the long sentences (privacy, terms, password, acceptance, QA).

## Word choices (keep them when you add texts)
| English | de | fr | el | pt-PT |
| --- | --- | --- | --- | --- |
| talent (the person who records) | Talent | talent | συμμετέχων | colaborador |
| leader | Leader | chef d'équipe | επικεφαλής | líder |
| head leader | Hauptleiter | responsable principal | κύριος επικεφαλής | líder principal |
| QA reviewer | QA-Prüfer | relecteur QA | ελεγκτής QA | revisor QA |
| task | Aufgabe | tâche | εργασία | tarefa |
| script | Skript | script | σενάριο | guião |
| sentence | Satz | phrase | πρόταση | frase |
| recording | Aufnahme | enregistrement | ηχογράφηση | gravação |
| submission | Einreichung | soumission | υποβολή | submissão |
| rework | Überarbeitung / Wiederholung | reprise | επανάληψη | repetição |
| delivery | Lieferung | livraison | παράδοση | entrega |
| acceptance (by the company) | Annahme | acceptation | αποδοχή | aceitação |
| password | Passwort | mot de passe | κωδικός πρόσβασης | palavra-passe |
| deadline | Frist | date limite | προθεσμία | prazo |

Address form: German "Sie", French "vous", Greek formal plural, Portuguese third person ("Introduza", "Escolha").

## Known weak points
- Short button labels were translated without seeing the button; check that they fit (German and Greek are long).
- The role words above are a decision, not a fact: change them in one place and search the four files.
- Anything not yet translated shows in English; `node tools/i18n-check.js` says how much is left.
