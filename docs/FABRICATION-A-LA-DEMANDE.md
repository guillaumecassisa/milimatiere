# Module « Fabrication à la demande & expédition en marque blanche »

Branche : `fabrication-a-la-demande`. Rien n'est actif en production tant que la base et la boîte de réception ne sont pas configurées.

## Ce que contient le module

| Partie | Chemins |
|---|---|
| Landing + 4 pages SEO | `/fabrication-a-la-demande`, `/fabrication-a-la-demande/{gravure-laser-marque-blanche, sous-traitance-decoupe-laser, production-pour-createurs, fulfillment-ecommerce}` |
| Formulaire de devis (3 étapes, fichiers privés) | `/fabrication-a-la-demande/demande` → `POST /api/fabrication/demande` |
| Espace partenaire (non indexé) | `/espace-pro` : tableau de bord, commandes, nouvelle commande, catalogue privé, import CSV, paramètres marque blanche |
| Réception des commandes par e-mail | `POST /api/inbound-email` (webhook) → `src/lib/fulfillment/pipeline.ts` |
| Back-office | `/admin/fabrication` : Kanban, e-mails reçus, partenaires et catalogues, demandes, simulateur de coût |
| Bon de livraison sans prix | `GET /api/fabrication/bon-de-livraison/[id]` |
| Export | `GET /api/admin/fabrication/export` |

Toutes les sources (e-mail, saisie, CSV, API future) créent des lignes dans la même table `fulfillment_orders`.

## Base de données

Migration additive : `supabase/migrations/0004_fabrication_a_la_demande.sql` (aucune table existante modifiée ni vidée).

- Un partenaire = une entreprise (`companies`) + `fulfillment_partners`. L'isolation repose sur `member_of(company_id)`.
- RLS : un partenaire ne lit que les lignes de son entreprise ; `inbound_emails`, `partner_requests` et `partner_product_costs` (prix de revient) sont réservés au personnel. Toutes les écritures passent par le serveur.
- Bucket privé `partner-files` (25 Mo par fichier), téléchargement par URL signée de 5 minutes.

Appliquer : `supabase db push`, ou exécuter le fichier dans l'éditeur SQL du projet. **Non appliquée au projet de production** : à faire après relecture.

## Brancher la boîte de réception

1. Choisir un fournisseur capable de transmettre les e-mails entrants en JSON : Postmark Inbound (format reconnu nativement), Cloudflare Email Workers, SendGrid Inbound Parse ou équivalent.
2. Créer l'adresse `commandes@<domaine>` avec la prise en charge des sous-adresses `commandes+<jeton>@<domaine>` (chaque partenaire a son jeton, visible dans son espace).
3. Configurer le webhook vers `https://milimatiere.com/api/inbound-email` avec l'en-tête `x-inbound-secret: <INBOUND_EMAIL_SECRET>`.
4. Renseigner `INBOUND_EMAIL_SECRET` (24 caractères minimum) et `INBOUND_EMAIL_DOMAIN` dans Vercel.

Format générique accepté (si le fournisseur n'est pas Postmark) :

```json
{ "messageId": "<id@fournisseur>", "from": "Vendeur <vendeur@boutique.fr>", "to": ["commandes+jeton@milimatiere.com"],
  "subject": "...", "text": "...", "html": "...",
  "attachments": [{ "filename": "photo.jpg", "contentType": "image/jpeg", "contentBase64": "..." }] }
```

### Ce que fait le circuit
- Copie privée du message original avant tout traitement ; jamais perdu, reprise possible depuis le back-office.
- Partenaire identifié par le jeton du destinataire, expéditeur vérifié contre la liste autorisée ; sinon « expéditeur non reconnu ».
- Doublons : identifiant de message, empreinte du contenu (retransferts), couple partenaire + n° de commande boutique.
- Extraction déterministe (Etsy, Shopify, WooCommerce, format libre structuré). L'IA de secours est désactivée par défaut et n'accepte que des valeurs présentes mot pour mot dans le message.
- Résultat : commande « à valider », « informations manquantes » (avec demande de précision préparée) ou étude de SKU. Aucune production ni aucun paiement ne démarre à la réception.
- Mode automatique (par partenaire, désactivé par défaut) : expéditeur vérifié, référence active, tarif connu, aucune anomalie, sous les plafonds de montant et de quantité.

## Variables d'environnement

Voir `.env.example`, section « Fabrication à la demande ». Indispensables : `SUPABASE_SERVICE_ROLE_KEY` (déjà requise par le site), `INBOUND_EMAIL_SECRET`, `INBOUND_EMAIL_DOMAIN`. Utiles : `RESEND_API_KEY`, `EMAIL_FROM`, `FULFILLMENT_TEAM_EMAIL`.

## Tests

```bash
npm run test:fabrication   # logique (36 contrôles), parcours d'import (18), RLS sur PostgreSQL local (15)
FULFILLMENT_LOCAL_DEMO=1 npx next start   # écrans avec données fictives locales, sans base
```

## Reste à faire avant activation
- Appliquer la migration 0004 et renseigner la clé service Supabase.
- Configurer la boîte `commandes@` et le webhook.
- Paramétrer l'envoi d'e-mails (Resend) pour les notifications.
- Faire valider juridiquement les conditions de partenariat (`docs/conditions-partenariat-modele.md`) et la mention RGPD sur les adresses des clients finaux.
- Phase 2 (architecture prête, non développée) : connecteurs Shopify, Etsy et WooCommerce par API officielles, paiement et facturation automatisés, intégration transporteurs, API partenaires.

## Suivi des conversions
Le site n'a ni outil d'analyse ni bandeau de consentement. Les conversions sont donc tracées côté serveur, sans cookie : demandes de devis (`partner_requests`), partenaires inscrits et activés (`fulfillment_partners.activated_at`), références validées (`partner_products.validated_at`), commandes (`fulfillment_orders`). Un outil d'analyse avec bandeau de consentement reste à choisir avant d'ajouter un suivi côté navigateur.
