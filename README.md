# SchoolManager RDC - Supabase + Vercel + GitHub
Version unique, deployable. Base reelle : 1 seule table app_data.

## 1. Supabase - SQL a lancer 1 fois
Ouvrir Supabase > SQL Editor > coller sql/01_setup.sql > Run.
Il cree :
- table app_data (id, key, data jsonb, updated_at)
- 1 ligne app_data key='schoolmanager_v1' avec tes 2 ecoles, 20 eleves, etc.
- bucket logos-ecoles public + policies Voir / Envoyer / Remplacer / Supprimer
Ne PAS creer saas_schools. Ne PAS creer sm_students. Tout est dans app_data.data.

## 2. GitHub
Creer repo : schoolmanager-rdc
Uploader : index.html + vercel.json + README.md
Commit : "SchoolManager RDC v1 Supabase"

## 3. Vercel
vercel.com > Add New > Project > Import schoolmanager-rdc > Deploy
Dans Settings > Environment Variables, ajouter :
VITE_SUPABASE_URL = ton URL Supabase
VITE_SUPABASE_ANON_KEY = ta cle anon (publique, jamais service_role)
Redeploy.

## 4. Dans l'app
Connexion : admin@schoolmanager.cd / admin123
Tu arrives sur tes 2 ecoles. Maxel : tu le crees toi-meme, il ne sera jamais supprime auto.

## Options integrees (manquantes avant)
1. Logo par ecole : Initiales + Forme (Rond/Carre/Bouclier/Losange) + Couleur + vrai fichier logo_url via bucket logos-ecoles. Sceau ecole en bas bulletin. Garde des Sceaux toujours en haut droite.
2. Bulletin 7eme CTEB dynamique IGE/P.S./015, 1 page A4, MINEDU-NC, cours dynamiques par domaine, calculs auto Tot / Pourcentage / Place / Decision.
3. Notes : selection Annee couplee + Classe + Matiere + Periode avant saisie, vide = non note jamais 0.
4. Pointage staff : selection Date + Role + Vacation, rapport Presences / Retards / Absences clair.
5. Horaire : cours -> grille Lundi-Samedi, salle occupable 2 vacations, conflit seulement meme salle + meme vacation + classe differente.
6. Abonnement = depense : paiement -> depense caisse SON ecole, meme devise, pas de double. Alertes Annuel 30j, Mensuel 10j.
7. Tuteur : choisir existant ou creer nouveau, 1 tuteur = plusieurs enfants, oeil mot de passe.
8. Modifier membre : identite modifiable, Matricule SM-2026-001 et Dossier DOS-2026-001 jamais modifiables, confirmation Ancien -> Nouveau.
9. Journal : qui, quoi, quand, ecole, pour chaque action.
10. Annee couplee sans fin : 2024-2025, 2025-2026, sans plafond.
11. Confirmation Admin : suppression / suspension / modification / validation abonnement = confirmation + motif + retaper nom exact pour suppression ecole.
12. CDF / USD separes, jamais melanges.
13. Donnees : lecture app_data -> affichage -> sauvegarde app_data. Deconnexion = fermer session, jamais effacer.
