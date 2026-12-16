 # Stockline — Fonctionnalités attendues par espace

Checklist de vérification construite à partir des maquettes Figma, du document des rôles et du cahier des charges.

**Comment l'utiliser.** Cocher une ligne `[x]` seulement après l'avoir testée dans l'application avec un vrai compte (pas seulement vue dans le code). Pour chaque écran, vérifier aussi les trois états : chargement, vide, erreur.

**Comptes de test conseillés :** 1 Super-Admin, 1 agent de support, 2 boutiques (A et B) avec chacune un admin, un caissier, un magasinier et un comptable.

---

## Sommaire

1. Espace public
2. Connexion et première connexion
3. Espace boutique
4. Console Super-Admin
5. Modules partagés
6. Matrice des accès par rôle
7. Comportements transversaux
8. Écarts connus entre maquettes et backend

---

# 1. ESPACE PUBLIC (sans compte)

## 1.1 Page d'accueil
- [ ] PUB-01 En-tête collant : logo, liens Fonctionnalités / Tarifs / À propos / Support, « Se connecter », « Créer mon compte »
- [ ] PUB-02 Présentation : badge de nouveauté, titre « Gérez votre boutique. Vendez plus vite. », sous-titre, 2 boutons d'action
- [ ] PUB-03 Aperçu visuel de la caisse (maquette stylisée)
- [ ] PUB-04 Statistiques de preuve sociale (**fictives dans la maquette : à masquer en production**)
- [ ] PUB-05 Section « Tout ce dont votre boutique a besoin » : 6 modules (Produits & Stock, Vente / Caisse POS, Clients & Créances, Fournisseurs, Trésorerie, Rapports & Analytics)
- [ ] PUB-06 Section tarifs : bascule Mensuel / Annuel −15 %
- [ ] PUB-07 3 cartes de plans chargées depuis l'API, plan « Le plus populaire » mis en avant
- [ ] PUB-08 Listes de fonctionnalités par plan (incluses / non incluses)
- [ ] PUB-09 Prix affichés en FCFA, identiques à ceux de l'API
- [ ] PUB-10 Bouton de plan → inscription avec le plan présélectionné
- [ ] PUB-11 Témoignages (**fictifs : à masquer en production**)
- [ ] PUB-12 Bandeau « Prêt à digitaliser votre boutique ? » avec bouton d'inscription
- [ ] PUB-13 Pied de page : Produit / Support / Légal
- [ ] PUB-14 Affichage correct sur mobile (menu adapté)

## 1.2 Inscription en 4 étapes
- [ ] PUB-20 Colonne gauche : retour à l'accueil, logo, « Créez votre espace », mention « examinée sous 24 h »
- [ ] PUB-21 Indicateur d'étapes : étape terminée en vert, étape active en bleu, étapes à venir grisées
- [ ] PUB-22 **Étape 1 — Boutique :** nom (obligatoire)
- [ ] PUB-23 Étape 1 : type d'activité en 6 cartes (Boutique de détail, Dépôt / Grossiste, Supermarché, Pharmacie, Quincaillerie, Autre)
- [ ] PUB-24 Étape 1 : adresse, ville (obligatoire, villes du Congo)
- [ ] PUB-25 **Étape 2 — Propriétaire :** nom complet, email, téléphone, mot de passe (œil afficher/masquer)
- [ ] PUB-26 Étape 2 : indicateur de force du mot de passe (4 barres + 8 caractères, majuscule, chiffre, caractère spécial)
- [ ] PUB-27 Étape 2 : téléphone **validé** (la maquette acceptait un texte invalide)
- [ ] PUB-28 **Étape 3 — Plan & facturation :** choix du plan parmi les 3 cartes
- [ ] PUB-29 Étape 3 : cycle Mensuel / Annuel (−15 %)
- [ ] PUB-30 Étape 3 : date de prélèvement préférée
- [ ] PUB-31 **Étape 4 — Récapitulatif :** 3 blocs (Boutique, Propriétaire, Plan) en lecture seule
- [ ] PUB-32 Étape 4 : case CGU / confidentialité obligatoire
- [ ] PUB-33 Bouton « Suivant » désactivé tant que l'étape est invalide ; boutons « Retour » et « Annuler »
- [ ] PUB-34 Soumission : message clair si email déjà utilisé, si demande déjà en cours, si trop de demandes
- [ ] PUB-35 Écran de confirmation : icône horloge, badge « En attente de validation », « 24 à 48 heures », 3 prochaines étapes, bouton « Retour à l'accueil »
- [ ] PUB-36 Le mot de passe saisi n'est jamais conservé après soumission

---

# 2. CONNEXION ET PREMIÈRE CONNEXION

## 2.1 Connexion
- [ ] AUT-01 Écran « Connexion » : email ou téléphone + mot de passe (œil)
- [ ] AUT-02 Lien « Mot de passe oublié ? » et lien « Retour à l'accueil »
- [ ] AUT-03 Message identique si l'identifiant n'existe pas ou si le mot de passe est faux
- [ ] AUT-04 Blocage temporaire du compte après plusieurs échecs, avec les minutes restantes
- [ ] AUT-05 Redirection selon le rôle : Super-Admin → console, autres → tableau de bord
- [ ] AUT-06 Session conservée après rechargement de la page (F5)
- [ ] AUT-07 Renouvellement automatique du jeton sans déconnexion visible
- [ ] AUT-08 Déconnexion : session coupée côté serveur et cache vidé
- [ ] AUT-09 Écran bloquant avec motif et email de contact si boutique gelée, bannie ou suspendue
- [ ] AUT-10 Compte agent gelé ou désactivé : connexion refusée avec message

## 2.2 Mot de passe oublié
- [ ] AUT-20 Demande par email, réponse neutre (l'adresse existe ou non)
- [ ] AUT-21 Lien de réinitialisation valable 1 heure, usage unique
- [ ] AUT-22 Nouveau mot de passe respectant les règles de force
- [ ] AUT-23 Toutes les sessions existantes coupées après réinitialisation

## 2.3 Première connexion d'un compte créé par la plateforme ou par un admin
- [ ] ONB-01 Modale bloquante « Bienvenue, {prénom} ! » avec le nom de la boutique
- [ ] ONB-02 Nouveau mot de passe + confirmation, impossible de continuer sans le définir
- [ ] ONB-03 Le mot de passe temporaire est refusé comme nouveau mot de passe
- [ ] ONB-04 Visite guidée en 4 étapes (premier produit, première vente, inviter un employé, paramètres), pastilles de progression
- [ ] ONB-05 Boutons « Passer » et « Suivant », fermeture possible
- [ ] ONB-06 La visite n'est proposée qu'une seule fois
- [ ] ONB-07 Widget « Complétez votre configuration » : logo et infos boutique, premier produit, inviter un employé, compteur 0/3, barre
- [ ] ONB-08 Les cases se cochent automatiquement après chaque action
- [ ] ONB-09 Le widget disparaît à 3/3 ou se ferme

---

# 3. ESPACE BOUTIQUE

Barre latérale (14 entrées, filtrées selon les droits) : Tableau de bord, Vente / Caisse (badge POS), Produits, Stock, Clients, Fournisseurs, Devis & Factures, Inventaire, Trésorerie, Utilisateurs, Messagerie, Tickets, Suggestions, Paramètres.

## 3.0 Structure commune
- [ ] BOU-01 Sélecteur de boutique en haut de la barre latérale
- [ ] BOU-02 Pied de barre latérale : nom de l'utilisateur, rôle, bouton de déconnexion
- [ ] BOU-03 Barre supérieure : titre et sous-titre de l'écran, badge « Synchronisé », bascule mode sombre, aide, cloche de notifications avec compteur, menu profil
- [ ] BOU-04 Une entrée de menu n'apparaît que si l'utilisateur a la permission
- [ ] BOU-05 Accès direct par URL à un écran non autorisé → page « Accès refusé »
- [ ] BOU-06 Aucune donnée d'une autre boutique n'est jamais visible (test avec 2 boutiques)

## 3.1 Tableau de bord
- [ ] DAS-01 Salutation selon l'heure + nom de la boutique + date en français
- [ ] DAS-02 Carte Ventes du jour : montant, évolution en % vs hier (vert / rouge)
- [ ] DAS-03 Carte Bénéfice du jour : montant, évolution
- [ ] DAS-04 Carte Valeur du stock : montant et nombre de références
- [ ] DAS-05 Carte Créances clients : montant et nombre de clients en retard
- [ ] DAS-06 Courbe des ventes et du bénéfice sur 7 jours
- [ ] DAS-07 Carte Alertes stock bas (3 produits, quantité, seuil) + lien « Voir tout le stock »
- [ ] DAS-08 Tableau Dernières ventes du jour (référence, heure, caissier, montant, mode de paiement, statut)
- [ ] DAS-09 Lien « Nouvelle vente »
- [ ] DAS-10 Bouton « Exporter le rapport » fonctionnel
- [ ] DAS-11 Mise à jour en direct quand une vente est faite sur un autre poste
- [ ] DAS-12 Les ventes annulées ne comptent dans aucun indicateur

## 3.2 Vente / Caisse (POS)
- [ ] POS-01 Barre de recherche produit avec résultats au fil de la frappe
- [ ] POS-02 Pastilles de catégories (Tous, Céréales, Huiles, Épicerie, Produits laitiers, Hygiène, Conserves, Boissons, Tabac, Ménage…)
- [ ] POS-03 Grille de produits : nom, prix, stock restant (orange si bas)
- [ ] POS-04 Un produit en rupture n'est pas vendable
- [ ] POS-05 Clic sur un produit = ajout au panier, pastille de quantité sur la carte
- [ ] POS-06 Panier : titre avec compteur, bouton « Vider », lignes avec − / + / ✕, prix unitaire, total de ligne
- [ ] POS-07 Panier vide : message « Panier vide — Sélectionnez des produits »
- [ ] POS-08 Total en gros, nombre d'articles
- [ ] POS-09 Champ « Client (optionnel) » avec recherche
- [ ] POS-10 Modes de paiement : Espèces, Mobile, Crédit
- [ ] POS-11 Paiement combiné (plusieurs modes sur une même vente), somme = total
- [ ] POS-12 Champ « Montant remis » et monnaie à rendre calculée
- [ ] POS-13 Crédit impossible sans client ; plafond de crédit respecté
- [ ] POS-14 Bouton « Valider la vente » désactivé si panier vide
- [ ] POS-15 Modale « Vente validée ! » : numéro de reçu, heure, lignes, total, mode de paiement
- [ ] POS-16 Boutons « Imprimer » et « Nouvelle vente »
- [ ] POS-17 Stock décrémenté, recette en trésorerie, créance client mise à jour
- [ ] POS-18 Stock insuffisant : message et lignes concernées signalées
- [ ] POS-19 Scan de code-barres à la douchette
- [ ] POS-20 Scan de code-barres à la caméra du téléphone
- [ ] POS-21 Alerte de stock bas après une vente qui franchit le seuil
- [ ] POS-22 Historique des ventes filtrable (jour, caissier, statut) avec totaux
- [ ] POS-23 Détail d'une vente et réimpression du ticket
- [ ] POS-24 Annulation d'une vente réservée à l'admin, motif obligatoire, stock restitué
- [ ] POS-25 Affichage mobile 390 px utilisable au comptoir
- [ ] POS-26 Fonctionnement hors connexion : vente enregistrée localement puis synchronisée
- [ ] POS-27 Une vente synchronisée deux fois n'apparaît qu'une seule fois

## 3.3 Produits & Catalogue
- [ ] PRO-01 En-tête « N produits enregistrés » + bouton « Ajouter un produit »
- [ ] PRO-02 Recherche par nom ou catégorie + filtre
- [ ] PRO-03 Colonnes : Produit (+ unité), Catégorie, Prix de vente, Prix d'achat, Marge en %, Stock, Statut
- [ ] PRO-04 Badge de statut : En stock / Stock bas / Rupture
- [ ] PRO-05 Actions modifier et supprimer (désactivation, historique conservé)
- [ ] PRO-06 Modale d'ajout : nom, catégorie, prix de vente, prix d'achat, stock initial, stock minimum (alerte), unité
- [ ] PRO-07 Prix de vente inférieur au prix d'achat refusé
- [ ] PRO-08 Création de catégorie à la volée
- [ ] PRO-09 Code-barres, référence interne, TVA, date de péremption
- [ ] PRO-10 Photo du produit
- [ ] PRO-11 Import en masse depuis un fichier, avec rapport (créés / ignorés / erreurs)
- [ ] PRO-12 Export du catalogue
- [ ] PRO-13 Limite de produits du plan respectée, avec message explicite
- [ ] PRO-14 Historique des changements de prix conservé
- [ ] PRO-15 État vide invitant à ajouter le premier produit

## 3.4 Stock & Mouvements
- [ ] STK-01 Bandeau jaune « N produits en dessous du seuil d'alerte » avec la liste
- [ ] STK-02 Journal : date/heure, produit, type (Entrée / Sortie / Ajustement), quantité ±, raison, utilisateur
- [ ] STK-03 Recherche produit ou raison + filtre « Tous les types »
- [ ] STK-04 Bouton « Nouvelle entrée / sortie »
- [ ] STK-05 Modale : bascule Entrée / Sortie, produit, quantité, raison
- [ ] STK-06 Ajustement manuel avec stock final souhaité
- [ ] STK-07 Sortie supérieure au stock refusée
- [ ] STK-08 Les ventes et les réceptions fournisseur apparaissent automatiquement dans le journal
- [ ] STK-09 Alerte de péremption proche
- [ ] STK-10 Notification de stock bas envoyée à l'admin et au magasinier au franchissement du seuil

## 3.5 Clients
- [ ] CLI-01 En-tête « N clients enregistrés » + bouton « Nouveau client »
- [ ] CLI-02 Recherche par nom ou téléphone
- [ ] CLI-03 Liste : initiales, nom, badge « Impayé » + « Doit : … » ou « Solde à jour »
- [ ] CLI-04 Filtre clients avec impayés et total des créances
- [ ] CLI-05 Fiche client : nom, téléphone, adresse
- [ ] CLI-06 Cartes « Montant impayé » et « Dernier achat »
- [ ] CLI-07 Bouton « Enregistrer un versement »
- [ ] CLI-08 Versement supérieur au solde refusé
- [ ] CLI-09 Historique des paiements (libellé, date, mode, montant)
- [ ] CLI-10 Historique des achats
- [ ] CLI-11 Factures impayées du client
- [ ] CLI-12 Création et modification d'un client
- [ ] CLI-13 Doublon de téléphone refusé avec le nom du client existant
- [ ] CLI-14 Catégorie (particulier / revendeur / entreprise) et plafond de crédit
- [ ] CLI-15 Un versement crée la recette correspondante en trésorerie

## 3.6 Fournisseurs
- [ ] FOU-01 En-tête « N fournisseurs » + bouton « Nouveau fournisseur »
- [ ] FOU-02 Recherche d'un fournisseur
- [ ] FOU-03 Liste : nom, badge « Doit », « Solde dû », ou « Compte soldé »
- [ ] FOU-04 Fiche : nom, téléphone, contact
- [ ] FOU-05 Cartes « Solde dû » et « Dernière commande »
- [ ] FOU-06 Bouton « Enregistrer un paiement » (paiement échelonné)
- [ ] FOU-07 Paiement supérieur à la dette refusé
- [ ] FOU-08 Historique des commandes (produit × quantité, montant, statut Payé / Impayé)
- [ ] FOU-09 Réception de marchandise : lignes, quantités, prix d'achat, montant payé comptant
- [ ] FOU-10 Une réception génère les entrées de stock et la dette du reste
- [ ] FOU-11 Un paiement crée la dépense correspondante en trésorerie
- [ ] FOU-12 Produits habituels du fournisseur

## 3.7 Devis & Factures
- [ ] DOC-01 Bouton « Nouveau document »
- [ ] DOC-02 4 indicateurs : Total facturé, Montant impayé, Devis en cours, Taux d'encaissement
- [ ] DOC-03 Onglets Tous / Factures / Devis + recherche par client ou référence
- [ ] DOC-04 Tableau : référence (FAC-… / DEV-…), type, client, date, échéance (rouge si dépassée), montant, statut
- [ ] DOC-05 Statuts : En attente, Payé, En retard, Accepté, Expiré
- [ ] DOC-06 Actions voir et télécharger
- [ ] DOC-07 Modale de création : bascule Facture / Devis, client, date d'émission, date d'échéance, notes
- [ ] DOC-08 Lignes du document avec produit, quantité, prix, TVA, remise et totaux calculés
- [ ] DOC-09 Numérotation séquentielle automatique, sans trou
- [ ] DOC-10 Modale de détail : dates, statut, montant, lignes, total
- [ ] DOC-11 « Télécharger PDF »
- [ ] DOC-12 « Envoyer rappel » par email au client
- [ ] DOC-13 Conversion d'un devis en facture, devis conservé et lié
- [ ] DOC-14 Changement de statut

## 3.8 Inventaire
- [ ] INV-01 Bouton « Démarrer un inventaire »
- [ ] INV-02 Cartes : Dernier inventaire (« il y a N jours »), Écarts détectés (+ déficit), Valeur inventoriée
- [ ] INV-03 Historique : référence, date, réalisé par, articles, écarts, valeur
- [ ] INV-04 Une seule session ouverte à la fois
- [ ] INV-05 Écran de comptage : bandeau « Inventaire en cours », barre de progression en %
- [ ] INV-06 Bandeau rouge « N écarts détectés »
- [ ] INV-07 Filtre des articles
- [ ] INV-08 Tableau : Article, Catégorie, Stock théorique, Quantité comptée, Écart, Statut
- [ ] INV-09 Statuts : Déficit, Excédent, Conforme, En attente
- [ ] INV-10 Écart recalculé à chaque saisie
- [ ] INV-11 Compteur « x / N articles comptés »
- [ ] INV-12 Bouton « Clôturer l'inventaire » avec confirmation irréversible
- [ ] INV-13 À la clôture, le stock est aligné et des mouvements d'ajustement sont créés
- [ ] INV-14 Les articles non comptés restent inchangés
- [ ] INV-15 Rapport d'inventaire archivable

## 3.9 Trésorerie
- [ ] TRE-01 Carte Solde de caisse (+ nom de la caisse)
- [ ] TRE-02 Carte Total recettes (vert) et Total dépenses (rouge) sur la période
- [ ] TRE-03 Sélecteur de période
- [ ] TRE-04 Journal de caisse groupé par jour, avec sous-totaux recettes / dépenses
- [ ] TRE-05 Libellé, mode de paiement, montant coloré, icône recette / dépense
- [ ] TRE-06 Bouton « Enregistrer » : Recette / Dépense, libellé, montant, mode de paiement
- [ ] TRE-07 Catégories de dépenses (marchandises, loyer, transport, salaires, divers)
- [ ] TRE-08 Les ventes, versements, réceptions et paiements fournisseurs apparaissent automatiquement
- [ ] TRE-09 Bouton « Clôture de caisse » : ouverture avec fonds, clôture avec montant compté
- [ ] TRE-10 Rapport de clôture : fonds théorique, fonds compté, écart, interprétation
- [ ] TRE-11 Seules les espèces entrent dans le fonds théorique
- [ ] TRE-12 Export comptable de la période

## 3.10 Utilisateurs & Droits
- [ ] USR-01 Onglets « Membres de l'équipe » / « Rôles & permissions »
- [ ] USR-02 Liste : avatar, nom, rôle (badge coloré), email, dernière connexion, statut Inactif
- [ ] USR-03 Bouton « Inviter un employé » : nom, email, téléphone, rôle
- [ ] USR-04 Mot de passe temporaire envoyé par email et affiché une fois à l'admin
- [ ] USR-05 Activer / désactiver un compte (interrupteur)
- [ ] USR-06 Geler / dégeler un agent avec motif
- [ ] USR-07 Réinitialiser le mot de passe d'un agent
- [ ] USR-08 Supprimer (désactiver) un agent
- [ ] USR-09 Un admin ne peut pas modifier son propre rôle ni se désactiver
- [ ] USR-10 La boutique garde toujours au moins un admin actif
- [ ] USR-11 Un agent gelé ou désactivé est déconnecté immédiatement
- [ ] USR-12 Limite d'utilisateurs du plan respectée
- [ ] USR-13 Création de rôles personnalisés avec sélecteur des 14 permissions
- [ ] USR-14 Modification d'un rôle appliquée aux porteurs sans reconnexion
- [ ] USR-15 Rôles prédéfinis visibles en lecture seule

## 3.11 Suggestions
- [ ] SUG-01 Bouton « Nouvelle suggestion » (titre, description, module)
- [ ] SUG-02 Onglets par module : Tous, Caisse, Stock, Clients, Factures, Rapports, Autre
- [ ] SUG-03 4 compteurs : En attente, En analyse, Planifié, Livré
- [ ] SUG-04 Carte : vote ▲ avec compteur, badges statut et module, auteur et date
- [ ] SUG-05 Un utilisateur ne vote qu'une fois (bascule)
- [ ] SUG-06 Réponse de l'équipe en encadré vert
- [ ] SUG-07 Admin : changer le statut (en attente, en analyse, planifié, livré, refusé) et répondre

## 3.12 Paramètres boutique
- [ ] PAR-01 Onglets Boutique / Utilisateurs / Rôles & permissions
- [ ] PAR-02 Informations : nom, adresse, téléphone, email, RCCM / numéro fiscal, devise
- [ ] PAR-03 Logo de la boutique
- [ ] PAR-04 Taux de TVA
- [ ] PAR-05 Enregistrement des modifications avec confirmation

---

# 4. CONSOLE SUPER-ADMIN

Barre latérale (13 entrées) : Vue d'ensemble, Demandes en attente, Boutiques, Abonnements & Facturation, Factures boutiques, Plans tarifaires, Analytique d'usage, Messagerie / Support, Tickets support, Notifications, Journaux & Sécurité, Feature Flags, Paramètres plateforme.

**Règle d'or à vérifier partout :** aucun écran de cet espace ne montre un produit, une vente, un client ou un chiffre d'affaires d'une boutique, et aucun bouton « voir la boutique » ou « se connecter en tant que » n'existe.

## 4.0 Structure commune
- [ ] SA-01 Barre latérale violette avec pastille « Plateforme opérationnelle »
- [ ] SA-02 Badges de compteurs : demandes en attente, messagerie, tickets
- [ ] SA-03 Profil connecté en bas (nom, « Super Administrateur »), bouton de déconnexion
- [ ] SA-04 Badge « Données protégées / Accès isolé » sur les écrans concernés
- [ ] SA-05 Un agent de support voit la console mais ne peut pas valider, rejeter, bannir, changer un plan ou modifier les paramètres

## 4.1 Vue d'ensemble
- [ ] OVR-01 Indicateur « Tous les systèmes opérationnels »
- [ ] OVR-02 Carte Boutiques actives (+ nouvelles ce mois)
- [ ] OVR-03 Carte MRR (+ évolution)
- [ ] OVR-04 Carte Utilisateurs actifs sur 30 jours
- [ ] OVR-05 Carte Comptes en retard
- [ ] OVR-06 Courbe d'évolution du MRR
- [ ] OVR-07 Répartition par plan (Starter / Pro / Enterprise)
- [ ] OVR-08 Actions rapides : demandes en attente, comptes en retard, support ouvert
- [ ] OVR-09 Fil d'activité récente

## 4.2 Demandes en attente
- [ ] DEM-01 Liste des demandes : nom de la boutique, plan, propriétaire, ville, date, statut
- [ ] DEM-02 Statuts : En attente, En cours de vérification
- [ ] DEM-03 Recherche d'une boutique ou d'un propriétaire
- [ ] DEM-04 Panneau « Dossier de demande » avec bandeau de confidentialité
- [ ] DEM-05 Blocs Boutique (nom, type, ville, adresse), Propriétaire (nom, email, téléphone), Plan & facturation (plan, cycle, date de soumission)
- [ ] DEM-06 Ouvrir un dossier le passe automatiquement « en cours de vérification »
- [ ] DEM-07 « Valider et créer le compte » : crée la boutique, l'admin, la première facture, les catégories par défaut
- [ ] DEM-08 Email d'activation avec identifiants temporaires envoyé au propriétaire
- [ ] DEM-09 Mot de passe temporaire affiché une seule fois au Super-Admin
- [ ] DEM-10 « Demander des informations complémentaires » avec message envoyé par email
- [ ] DEM-11 « Rejeter la demande » avec motif obligatoire envoyé par email
- [ ] DEM-12 Une demande déjà traitée ne peut plus être retraitée
- [ ] DEM-13 Notification en temps réel à l'arrivée d'une nouvelle demande

## 4.3 Boutiques (annuaire des tenants)
- [ ] SHP-01 Bandeau « Données protégées / Accès isolé »
- [ ] SHP-02 Compteur « N boutiques · N actives » et recherche
- [ ] SHP-03 Colonnes : ID (T001), boutique + date d'inscription, plan, statut, propriétaire (nom + email), quota DB (jauge colorée), renouvellement
- [ ] SHP-04 Statuts : Actif, En retard, Suspendu
- [ ] SHP-05 Menu d'actions : Modifier le plan, Geler, Bannir
- [ ] SHP-06 Geler avec durée au choix (de 24 h à indéfini) et motif
- [ ] SHP-07 Dégeler
- [ ] SHP-08 Bannir avec motif et confirmation en tapant « BANNIR »
- [ ] SHP-09 Débannir
- [ ] SHP-10 Gel ou bannissement : sessions des employés coupées immédiatement, email au propriétaire
- [ ] SHP-11 Un gel temporaire se lève automatiquement à échéance
- [ ] SHP-12 Fiche d'une boutique : statut, quotas, historique de facturation, journal des actions (jamais de données commerciales)
- [ ] SHP-13 Chaque consultation d'une fiche est tracée dans le journal d'audit

## 4.4 Abonnements & Facturation
- [ ] BIL-01 Cartes : MRR, ARR estimé, Renouvellements du mois, Impayés en cours
- [ ] BIL-02 Liste « Comptes en retard de paiement » (boutique, email, montant, jours de retard)
- [ ] BIL-03 Encadré « Passerelles de paiement Mobile Money » (état de chaque passerelle)
- [ ] BIL-04 Tableau « Dernières factures émises »
- [ ] BIL-05 Déclenchement d'un paiement Mobile Money pour une facture
- [ ] BIL-06 Suivi du statut du paiement jusqu'à succès ou échec
- [ ] BIL-07 Facture soldée, abonnement prolongé et compte réactivé après paiement confirmé
- [ ] BIL-08 Notification de la boutique et de la plateforme après paiement

## 4.5 Factures boutiques
- [ ] FAC-01 Bouton « Exporter CSV »
- [ ] FAC-02 4 totaux : Total (sélection), Encaissé, En attente, En retard
- [ ] FAC-03 Recherche par boutique ou numéro + filtres Plan, Statut, Période
- [ ] FAC-04 Tableau : numéro (PF-…), boutique, plan, période, montant, échéance, statut
- [ ] FAC-05 Actions : voir l'aperçu, imprimer
- [ ] FAC-06 Aperçu : en-tête Stockline Africa, facturé à, ligne d'abonnement, total, échéance, statut
- [ ] FAC-07 Boutons « Imprimer » et « PDF » dans l'aperçu
- [ ] FAC-08 Relance d'un impayé par email

## 4.6 Plans tarifaires
- [ ] PLN-01 Bouton « Nouveau plan »
- [ ] PLN-02 Cartes des plans : nom, prix, utilisateurs, produits, fonctionnalités incluses, « +N autres »
- [ ] PLN-03 Badge Publié / Masqué et bascule de publication
- [ ] PLN-04 Bandeau explicatif (plans publiés visibles sur la page d'inscription)
- [ ] PLN-05 Modale « Modifier » : nom, prix, facturation, max utilisateurs, max produits
- [ ] PLN-06 Sélecteur de fonctionnalités incluses avec compteur
- [ ] PLN-07 Modale « Nouveau plan tarifaire » + bouton « Publier le plan »
- [ ] PLN-08 Carte « Créer un plan personnalisé »
- [ ] PLN-09 Quota « illimité » (∞)
- [ ] PLN-10 Masquer un plan encore utilisé demande une confirmation, sans affecter les abonnements en cours
- [ ] PLN-11 Un plan masqué n'apparaît plus sur la page d'inscription

## 4.7 Analytique d'usage
- [ ] ANA-01 Bandeau « Données agrégées et anonymisées »
- [ ] ANA-02 Courbe de croissance des tenants (nouvelles inscriptions et total actifs)
- [ ] ANA-03 Modules les plus utilisés (barres, nombre de sessions sur 30 jours)
- [ ] ANA-04 Modules les moins utilisés
- [ ] ANA-05 Taux d'adoption par plan (POS, Stock, Clients, Trésorerie)
- [ ] ANA-06 Les compteurs se remplissent réellement (consolidation quotidienne)

## 4.8 Messagerie / Support
- [ ] SMS-01 Liste des conversations : expéditeur, boutique, objet, aperçu, heure, statut (Ouvert / En cours / Résolu), point de non-lu
- [ ] SMS-02 Fil de discussion avec bulles (support à droite en violet)
- [ ] SMS-03 Badge « Aucune donnée boutique visible »
- [ ] SMS-04 Champ de réponse et bouton « Envoyer »
- [ ] SMS-05 Messages en temps réel et compteur de non-lus

## 4.9 Tickets support
- [ ] STI-01 Filtres : Tous, Ouvert, En cours, Résolu, Fermé + recherche
- [ ] STI-02 Liste : référence (SA-001), statut, priorité (Urgente, Haute, Normale), sujet, boutique, date
- [ ] STI-03 Panneau de détail avec description et fil de réponses
- [ ] STI-04 Réponse « en tant que Support Stockline »
- [ ] STI-05 Changement de statut depuis le panneau
- [ ] STI-06 Badge « Données protégées / Accès isolé »

## 4.10 Notifications
- [ ] NOT-01 Compteur de non-lues + « Tout marquer comme lu »
- [ ] NOT-02 Onglets : Toutes, Comptes, Facturation, Sécurité, Système (avec compteurs)
- [ ] NOT-03 Événements : nouvelle demande d'inscription, paiement en retard, tentative de connexion suspecte, passerelle dégradée, renouvellements imminents, mise à jour déployée
- [ ] NOT-04 Point violet sur les non lues, horodatage relatif
- [ ] NOT-05 Arrivée en temps réel sans recharger la page

## 4.11 Journaux & Sécurité
- [ ] LOG-01 Santé de l'infrastructure : API, base de données, CDN, worker de notification, service de facturation
- [ ] LOG-02 Bandeau rouge d'alerte sécurité (tentatives de connexion échouées, IP, localisation)
- [ ] LOG-03 Boutons « Bloquer définitivement l'IP » et « Voir le détail »
- [ ] LOG-04 Journal d'audit : horodatage, événement, sévérité (Haute, Moyenne, Info)
- [ ] LOG-05 Filtres par sévérité, action, boutique, période
- [ ] LOG-06 Les actions sensibles (gel, bannissement, changement de plan, annulation de vente, modification de prix) apparaissent dans le journal

## 4.12 Feature Flags
- [ ] FLG-01 Liste : nom, badge Production / Staging, description, clé technique, déploiement
- [ ] FLG-02 Interrupteur d'activation
- [ ] FLG-03 Ciblage : global, par plan, bêta fermée, pourcentage
- [ ] FLG-04 Création d'un nouveau flag
- [ ] FLG-05 Une boutique ne voit une fonctionnalité que si son flag est actif pour elle

## 4.13 Paramètres plateforme
- [ ] PLT-01 Onglet Général : nom de la plateforme, URL principale, email support, email de facturation, devise par défaut, fuseau horaire
- [ ] PLT-02 Onglet Emails & Notifications : serveur SMTP, port, expéditeur par défaut
- [ ] PLT-03 Cases : email de bienvenue, rappel de paiement, suspension de compte, alertes système
- [ ] PLT-04 Onglet Limites & Quotas : boutiques, produits, utilisateurs, stockage pour chaque plan
- [ ] PLT-05 Bouton « Sauvegarder les modifications » avec confirmation
- [ ] PLT-06 Modifier une section ne modifie pas les autres
- [ ] PLT-07 Délai de grâce avant suspension et jours de relance paramétrables

---

# 5. MODULES PARTAGÉS (boutique et plateforme)

## 5.1 Notifications (côté boutique)
- [ ] SHN-01 Cloche avec compteur dans la barre supérieure
- [ ] SHN-02 Menu déroulant avec les notifications récentes
- [ ] SHN-03 Clic sur une notification : marquée lue + ouverture de l'écran concerné
- [ ] SHN-04 Alertes reçues : stock bas, péremption, échéances de créances et de dettes, paiement d'abonnement, réponses aux tickets
- [ ] SHN-05 Filtres par catégorie

## 5.2 Tickets
- [ ] SHT-01 Un agent crée un ticket vers l'admin de sa boutique et suit son état
- [ ] SHT-02 Un admin voit tous les tickets de sa boutique et change leur statut (ouvert → en cours → résolu → fermé)
- [ ] SHT-03 Un admin crée un ticket vers le support Stockline
- [ ] SHT-04 Un agent ne peut pas ouvrir de ticket vers le support Stockline
- [ ] SHT-05 Fil de réponses, priorité, catégorie
- [ ] SHT-06 Un agent ne voit jamais les tickets des autres agents

## 5.3 Messagerie
- [ ] SHM-01 Messages directs entre membres d'une même boutique
- [ ] SHM-02 Création de groupes
- [ ] SHM-03 Messages en temps réel
- [ ] SHM-04 Compteur de non-lus par conversation
- [ ] SHM-05 Conversation avec le support Stockline (admin uniquement)
- [ ] SHM-06 Impossible d'écrire à quelqu'un d'une autre boutique

---

# 6. MATRICE DES ACCÈS PAR RÔLE

| Écran | Admin | Caissier | Magasinier | Comptable | Rôle sur mesure |
|---|:-:|:-:|:-:|:-:|:-:|
| Tableau de bord | ✅ | — | — | ✅ (KPI financiers) | selon cases |
| Vente / Caisse | ✅ | ✅ | — | — | selon cases |
| Produits | ✅ | — | ✅ | — | selon cases |
| Stock & Mouvements | ✅ | — | ✅ | — | selon cases |
| Clients | ✅ | ✅ (consulter, ajouter) | — | ✅ (consulter) | selon cases |
| Fournisseurs | ✅ | — | — | ✅ (consulter) | selon cases |
| Devis & Factures | ✅ | ✅ (consulter, créer) | — | ✅ (complet) | selon cases |
| Inventaire | ✅ | — | ✅ (réaliser, valider) | — | selon cases |
| Trésorerie | ✅ | — | — | ✅ | selon cases |
| Utilisateurs & Droits | ✅ | — | — | — | selon cases |
| Messagerie | ✅ | ✅ | ✅ | ✅ | selon cases |
| Tickets | ✅ (tous) | ✅ (les siens) | ✅ (les siens) | ✅ (les siens) | selon cases |
| Suggestions | ✅ (répond) | — | — | — | selon cases |
| Paramètres | ✅ | — | — | — | selon cases |
| Annuler une vente | ✅ | — | — | — | — |

Cases à tester, une par une :
- [ ] ROL-01 Chaque rôle ne voit dans le menu que ses écrans
- [ ] ROL-02 Chaque rôle reçoit « Accès refusé » en tapant l'URL d'un écran interdit
- [ ] ROL-03 Un rôle sur mesure se comporte exactement selon les 14 permissions cochées
- [ ] ROL-04 Super-Admin : accès console uniquement, aucun accès aux écrans boutique
- [ ] ROL-05 Agent de support : console en consultation, sans les actions engageantes

Les 14 permissions : Tableau de bord, Vente / Caisse, Produits, Stock, Clients, Fournisseurs, Devis & Factures, Inventaire, Trésorerie, Utilisateurs, Messagerie, Tickets, Suggestions, Paramètres.

---

# 7. COMPORTEMENTS TRANSVERSAUX

- [ ] TRV-01 **Boutique gelée :** écran bloquant avec message et email de contact
- [ ] TRV-02 **Boutique bannie :** même écran avec le motif du bannissement
- [ ] TRV-03 **Boutique suspendue pour impayé :** accès refusé avec message
- [ ] TRV-04 **Agent gelé :** ne peut plus se connecter (géré par l'admin de sa boutique)
- [ ] TRV-05 **Mode sombre / clair** disponible pour tous les rôles
- [ ] TRV-06 **Notifications en temps réel** (badge, liste, toast)
- [ ] TRV-07 **Mode hors connexion :** badge « Synchronisé » / « Hors ligne », ventes en file d'attente, synchronisation au retour du réseau
- [ ] TRV-08 **Application installable** sur téléphone (PWA)
- [ ] TRV-09 **Navigation sans rechargement de page**
- [ ] TRV-10 **Recherches** avec résultats au fil de la frappe, sans requête à chaque touche
- [ ] TRV-11 **Responsive :** caisse en 390 px, autres écrans utilisables sur tablette
- [ ] TRV-12 **Devise :** tous les montants en FCFA, formatés avec séparateur de milliers
- [ ] TRV-13 **Dates et libellés en français**
- [ ] TRV-14 **Limites de plan :** nombre de produits et d'utilisateurs bloqués au quota avec message explicite
- [ ] TRV-15 **Isolation :** deux boutiques de test ne voient jamais les données l'une de l'autre, ni par l'interface ni par l'URL
- [ ] TRV-16 **Audit :** modification de prix, annulation de vente, ajustement de stock, gel, bannissement, changement de plan tracés
- [ ] TRV-17 **Documentation de l'API** disponible sur /api-docs, à jour avec toutes les routes
- [ ] TRV-18 **Aucune erreur** dans la console du navigateur sur le parcours complet

### Parcours de bout en bout à rejouer avant la mise en ligne
1. Un visiteur s'inscrit (4 étapes) et voit « En attente de validation »
2. Le Super-Admin voit la demande, la valide, le mot de passe temporaire s'affiche
3. Le nouvel admin se connecte, change son mot de passe, voit la visite guidée
4. Il crée des produits (dont un import), invite un caissier
5. Le caissier fait une vente en espèces, puis une vente mixte, puis une vente à crédit
6. L'admin enregistre le versement du client, annule une vente
7. Réception d'une livraison fournisseur avec paiement partiel
8. Inventaire : comptage avec écarts puis clôture
9. Clôture de caisse avec lecture de l'écart
10. Création et envoi d'une facture, conversion d'un devis
11. Ticket vers le support, réponse du Super-Admin
12. Le Super-Admin gèle la boutique 24 h : les employés sont déconnectés
13. Paiement de l'abonnement par Mobile Money, réactivation

---

# 8. ÉCARTS CONNUS ENTRE MAQUETTES ET BACKEND

Ces points apparaissent dans les maquettes ou le cahier des charges mais ne sont pas (ou pas entièrement) couverts par le backend actuel. À décider : construire maintenant, ou classer en V2.

| # | Fonctionnalité | Situation |
|---|---|---|
| 1 | **Sélecteur de fonctionnalités d'un plan** (≈ 17 cases dans la maquette : Rapports avancés, Export PDF/Excel, Sauvegarde automatique, API & intégrations…) | Le backend n'accepte que les 14 permissions. Les 3 ou 4 cases supplémentaires seraient refusées. À aligner. |
| 2 | **Enregistrer les informations de la boutique et son logo** (Paramètres, checklist « Ajouter votre logo ») | Aucun endpoint de modification de la boutique. |
| 3 | **Photo du produit, logo** | Aucun endpoint d'envoi d'image (seule l'adresse de l'image est stockée). |
| 4 | **Bloquer définitivement une IP** (Journaux & Sécurité) | Aucun endpoint. Le bouton doit être désactivé. |
| 5 | **Boutique qui paie elle-même son abonnement** et écran « Mon abonnement » | Seul le Super-Admin peut déclencher un paiement. Le lien de paiement des emails de relance ne mène nulle part. |
| 6 | **Facturation récurrente automatique, passage en retard, relances J-7/J-3/J0, suspension après délai de grâce** | Seule la première facture est créée. Aucune tâche planifiée n'existe. |
| 7 | **Consolidation des compteurs d'usage** | La fonction existe mais n'est jamais appelée : l'écran Analytique d'usage reste vide. |
| 8 | **Génération de PDF** (factures, reçus, rapport d'inventaire) | Aucun PDF généré côté serveur. À faire par impression navigateur côté frontend. |
| 9 | **Impression sur imprimante thermique, envoi du reçu par email / SMS / WhatsApp** | Non implémentés. |
| 10 | **Authentification à deux facteurs du Super-Admin** | Non implémentée. |
| 11 | **Notifications push sur mobile** | Non implémentées (notifications dans l'application uniquement). |
| 12 | **Suppression définitive d'un agent** | Le backend le désactive seulement (historique conservé). L'icône corbeille doit donc signifier « désactiver ». |
| 13 | **Passerelle Genius Pay** | Fichier prêt mais à compléter avec la documentation officielle. |
| 14 | **Fonctionnalités du cahier des charges reportées à la V2** | Programme de fidélité (écran), promotions, multi-dépôts et transferts, bons de commande fournisseurs, étiquettes de codes-barres, bons de livraison, récapitulatif quotidien, tarifs préférentiels par catégorie de client. |

*Les points 1 à 7 sont ceux à trancher en priorité : ils conditionnent le bon fonctionnement du parcours « inscription → abonnement ».*
