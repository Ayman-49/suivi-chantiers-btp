# Version de Mohamed Amine — tâches et incidents

Cette application Expo autonome regroupe les écrans et l’API du module tâches et incidents. Elle est conservée dans son propre dossier pour ne pas remplacer l’application principale du dépôt.

## Lancer l’application mobile

Depuis ce dossier :

```powershell
Copy-Item .env.example .env.local
```

Dans `.env.local`, remplace `192.168.1.XX` par l’adresse IPv4 du PC sur le réseau Wi-Fi. Puis lance :

```powershell
npm install
npm start
```

## API et base de données

Les routes PHP et le schéma sont dans `backend/`. Suis `backend/README.md` pour installer l’API sous XAMPP et configurer la base `btp_suivi`. L’application doit pointer vers le dossier API installé sous XAMPP.
