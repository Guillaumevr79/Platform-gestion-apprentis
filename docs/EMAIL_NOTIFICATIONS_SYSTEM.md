# 📧 Système de Notifications par Email

## Vue d'ensemble

Le système de notifications par email a été intégré dans l'application SIGL pour:

1. **Notifier les utilisateurs** des actions importantes (commentaires, évaluations, etc.)
2. **Rappeler les deadlines** approchant des journaux et zones de dépôt
3. **Informer tuteur/MA** des nouvelles soumissions d'apprentis

## Architecture

### 1. Services d'Email

**Fichier**: `backend/app/services/email_notification_service.py`

Service centralisé pour envoyer tous les types d'emails:

```python
from app.services.email_notification_service import get_email_notification_service

email_service = get_email_notification_service()

# Envoyer un email de notification
email_service.send_journal_submitted_notification(
    recipient_email="tuteur@example.com",
    recipient_name="Jean Dupont",
    apprenti_name="Marie Martin",
    journal_title="Journal Semaine 1"
)
```

### 2. Modèles d'Emails

**Fichier**: `backend/app/utils/email_templates.py`

Modèles HTML réutilisables pour différents types de notifications:

- ✅ `journal_submitted` - Nouveau journal soumis
- ✅ `deliverable_submitted` - Nouveau livrable soumis
- ✅ `journal_deadline_approaching` - Rappel délai journal
- ✅ `deposit_zone_deadline_approaching` - Rappel délai dépôt
- ✅ `comment_added` - Nouveau commentaire
- ✅ `evaluation_received` - Nouvelle évaluation
- ✅ `apprenti_assigned` - Nouvel apprenti assigné

### 3. Scheduler de Rappels

**Fichier**: `backend/app/services/notification_scheduler.py`

Tâches programmées pour vérifier les deadlines:

```python
from app.services.notification_scheduler import create_scheduler

scheduler = create_scheduler(db)

# Déclencher les vérifications
await scheduler.run_daily_checks()
```

**Rappels envoyés pour**:

- Journaux expirant dans 3, 7 et 14 jours
- Zones de dépôt expirant dans 3, 7 et 14 jours

## Intégrations

### Commentaires

Quand un commentaire est ajouté:

```
CommentService.create_comment()
  → email_service.send_comment_notification()
```

**Destinataire**: L'apprenti dont le document est commenté

### Évaluations

Quand une évaluation est créée:

```
EvaluationService.create_evaluation()
  → email_service.send_evaluation_notification()
```

**Destinataire**: L'apprenti évalué

### Journaux/Livrables

Les notifications de soumission doivent être intégrées dans:

- `JournalService.submit_journal()`
- `DeliverableService.submit_deliverable()`

À ajouter:

```python
email_service.send_journal_submitted_notification(
    recipient_email=tuteur_email,
    recipient_name=tuteur_name,
    apprenti_name=apprenti_name,
    journal_title=journal.title
)
```

## Configuration SMTP

**Fichier**: `backend/.env`

```env
# SMTP configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=no.reply.sigl2025@gmail.com
SMTP_PASSWORD=ahor kbmq nsis kpjd
SMTP_FROM=siglproject
SMTP_USE_TLS=true
SMTP_DISABLED=false
```

**En développement**:

- Définir `SMTP_DISABLED=true` pour désactiver l'envoi réel
- Les logs afficheront les emails en stdout

**En production**:

- Configurer un serveur SMTP réel (Gmail, SendGrid, etc.)
- Utiliser des variables d'environnement sécurisées

## API Endpoints

### Déclencher les rappels manuellement

```bash
POST /api/notifications/email/trigger-reminders
Authorization: Bearer {token}
```

**Réponse**:

```json
{
  "status": "success",
  "message": "Rappels de deadlines envoyés avec succès"
}
```

**Restriction**: Admin ou Coordinatrice uniquement

### Vérifier la configuration email

```bash
GET /api/notifications/email/config
Authorization: Bearer {token}
```

**Réponse**:

```json
{
  "smtp_enabled": true,
  "smtp_host": "smtp.gmail.com",
  "smtp_port": 587,
  "smtp_user": "no.reply.sigl2025@gmail.com",
  "smtp_from": "siglproject",
  "smtp_use_tls": true,
  "status": "✅ Configuré"
}
```

## Flux d'Emails

### 1️⃣ Commentaire ajouté

```
Apprenti fait un commentaire
    ↓
CommentService.create_comment()
    ↓
email_service.send_comment_notification()
    ↓
📧 Email envoyé à l'auteur du document
```

### 2️⃣ Évaluation reçue

```
Tuteur crée une évaluation
    ↓
EvaluationService.create_evaluation()
    ↓
email_service.send_evaluation_notification()
    ↓
📧 Email envoyé à l'apprenti
```

### 3️⃣ Rappel de deadline

```
Scheduler daily_checks()
    ↓
Cherche journaux/zones expirant bientôt
    ↓
Pour chaque deadline approchante:
    email_service.send_*_deadline_reminder()
    ↓
📧 Emails envoyés aux apprentis
```

## Exemple d'Email

### Sujet

```
SIGL - Nouveau commentaire sur votre journal
```

### Contenu HTML

```html
<h2>Nouveau commentaire reçu</h2>
<p>Bonjour Marie Martin,</p>
<p>
  <strong>Jean Dupont</strong> a ajouté un commentaire sur votre journal
  <strong>Journal Semaine 1</strong>.
</p>

<blockquote
  style="border-left: 3px solid #667eea; padding-left: 10px; margin: 10px 0;"
>
  Excellent travail! Votre analyse est complète.
</blockquote>

<p>
  <a href="http://localhost:5173/manager">Répondre au commentaire</a>
</p>
```

## TODO - Prochaines Étapes

### Court terme

- [ ] Implémenter les notifications pour journal/livrable submis
- [ ] Ajouter task Celery pour scheduler (au lieu d'appel manuel)
- [ ] Tester les emails avec différents providers

### Moyen terme

- [ ] Ajouter les préférences de notifications par utilisateur
- [ ] Implémenter unsubscribe link
- [ ] Support des notifications en-app (Toast) en plus des emails
- [ ] Logging des emails envoyés en base de données

### Long terme

- [ ] Templates d'emails personnalisables par établissement
- [ ] Webhooks pour intégration avec services externes
- [ ] Analytics sur les taux d'ouverture d'emails

## Tests

Pour tester en développement:

```bash
# 1. Vérifier la config SMTP
curl -X GET http://localhost:8000/api/notifications/email/config \
  -H "Authorization: Bearer {admin_token}"

# 2. Déclencher les rappels manuellement
curl -X POST http://localhost:8000/api/notifications/email/trigger-reminders \
  -H "Authorization: Bearer {admin_token}"

# 3. Vérifier les logs
docker-compose logs backend | grep "email-notification"
```

## Dépannage

### Les emails ne sont pas envoyés

1. **Vérifier la configuration**:

   ```python
   from app.utils.mailer import _get_smtp_config
   config = _get_smtp_config()
   print(config)
   ```

2. **Vérifier les logs**:

   ```bash
   docker-compose logs backend | grep -i email
   ```

3. **Vérifier SMTP_DISABLED**:

   - Si `SMTP_DISABLED=true`, les emails ne sont pas envoyés réellement
   - Changer à `SMTP_DISABLED=false` en production

4. **Tester la connexion SMTP**:
   ```python
   import smtplib
   server = smtplib.SMTP("smtp.gmail.com", 587)
   server.starttls()
   server.login("email@gmail.com", "password")
   server.quit()
   ```

## Sécurité

- ✅ Les emails ne contiennent pas de tokens ou données sensibles
- ✅ Les liens redéploient vers le frontend (pas de tokens directes)
- ✅ Seul les utilisateurs autorisés peuvent vérifier la config email
- ✅ Les mots de passe SMTP ne sont jamais loggés

---

**Dernière mise à jour**: 16 Janvier 2026
**Version**: 1.0.0
