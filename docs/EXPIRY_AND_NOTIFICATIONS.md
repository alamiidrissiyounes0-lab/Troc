# TROC 2.9 — expiration et notifications

## Expiration automatique

Le serveur démarre un worker léger qui appelle `expireDueExchanges` au démarrage puis à intervalle régulier (60 secondes par défaut, configurable avec `MAINTENANCE_INTERVAL_MS`, minimum 5 secondes). Le traitement ne vise que les échanges `PROPOSED`, `NEGOTIATING` ou `ACCEPTED` dont `expires_at` est dépassé. Les lignes d'échanges sont verrouillées avec `FOR UPDATE SKIP LOCKED` afin que plusieurs instances puissent se partager le travail sans traiter simultanément la même ligne.

Le traitement passe l'échange à `CANCELLED`, libère les réservations associées et remet en `PUBLISHED` uniquement les annonces encore `RESERVED`. Les annonces `ARCHIVED`, `REMOVED`, `EXCHANGED` ou déjà `PUBLISHED` ne sont pas modifiées. L'événement `EXCHANGE_EXPIRED` est historisé.

## Outbox de notifications

La migration 007 crée une outbox durable. Un trigger sur `exchange_events` crée une notification générique pour les autres participants. Le payload ne contient ni les conditions négociées, ni le texte des messages, ni les données privées : uniquement `exchangeId` et `eventId`. Le dépôt PostgreSQL fournit les méthodes de réservation (`claimNotificationOutbox`), de succès et de nouvelle tentative avec délai exponentiel plafonné ; après huit tentatives, l'entrée passe à `DEAD`.

Aucun fournisseur de push/e-mail/SMS n'est sélectionné dans cette version. L'outbox stocke les notifications en attente ; la livraison externe n'est donc pas revendiquée comme opérationnelle. Le connecteur de livraison sera choisi après comparaison des prestataires disponibles au Maroc et des exigences Android/iOS/web.

## Déploiement

Appliquer manuellement `database/migrations/007_expiry_and_notification_outbox.sql` après les migrations 001–006. Ne pas démarrer plusieurs workers dans le même processus. Plusieurs instances applicatives peuvent fonctionner grâce à `SKIP LOCKED`. En mémoire, l'expiration sert au développement uniquement ; le mode mémoire n'est pas adapté à la production.
