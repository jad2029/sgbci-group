# 🚀 Déploiement NovaBanque Worker — Guide complet

## Méthode 1 : Interface Web Cloudflare (la plus simple — 2 minutes)

### Étape 1 — Créer un compte Cloudflare
→ https://dash.cloudflare.com/sign-up (gratuit, pas de CB requise)

### Étape 2 — Créer le Worker
1. Connectez-vous sur https://dash.cloudflare.com
2. Menu gauche → **Workers & Pages**
3. Cliquez **Create** → **Create Worker**
4. Donnez-lui le nom : `novabanque-email`
5. Cliquez **Deploy** (pour créer avec le code par défaut)
6. Cliquez **Edit code**
7. **Effacez** tout le code existant
8. **Copiez-collez** tout le contenu du fichier `worker.js`
9. Cliquez **Deploy** en haut à droite

### Étape 3 — Récupérer votre URL
Après déploiement, votre Worker sera disponible à :
```
https://novabanque-email.<votre-sous-domaine>.workers.dev
```
Exemple : `https://novabanque-email.john.workers.dev`

### Étape 4 — Tester le Worker
Ouvrez dans votre navigateur :
```
https://novabanque-email.<votre-sous-domaine>.workers.dev/
```
Vous devez voir :
```json
{"status":"ok","service":"NovaBanque Email Worker","version":"1.0.0"}
```

### Étape 5 — Mettre à jour banque.html
Dans `banque.html`, remplacez la variable :
```javascript
var WORKER_URL = 'https://novabanque-email.<votre-sous-domaine>.workers.dev';
```

---

## Méthode 2 : CLI Wrangler (pour développeurs)

```bash
# Installer Wrangler
npm install -g wrangler

# Se connecter
wrangler login

# Déployer
cd novabanque-worker
wrangler deploy

# Voir les logs en direct
wrangler tail
```

---

## Limites du plan gratuit Cloudflare Workers
- ✅ **100 000 requêtes/jour** (largement suffisant)
- ✅ **10ms CPU par requête**
- ✅ **Zéro cold start** (toujours rapide)
- ✅ **Gratuit à vie** sans CB

---

## Structure des requêtes envoyées par banque.html

```
POST https://votre-worker.workers.dev/send-email
Content-Type: application/json

{
  "to": "client@email.com",
  "subject": "✅ Virement de 500,00 € — Reçu NovaBanque",
  "html": "<html>...</html>",
  "attachments": [{
    "filename": "recu_virement_NVB-123.html",
    "content": "base64encodedcontent..."
  }]
}
```

## Réponse succès
```json
{"success": true, "id": "resend-email-id"}
```

## Réponse erreur
```json
{"error": "Message d'erreur"}
```
