/*
========================================
 PRÉSENCE+ : GESTION DE LA BASE DE DONNÉES
========================================
*/

const DB_NAME = "PresencePlusDB";
const DB_VERSION = 1;

let db;

// ========================================
// 1. OUVERTURE DE LA BASE DE DONNÉES
// ========================================

function ouvrirBaseDeDonnees() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = function (event) {
            const database = event.target.result;

            // Étudiants
            if (!database.objectStoreNames.contains("etudiants")) {
                const etudiants = database.createObjectStore(
                    "etudiants",
                    { keyPath: "matricule" }
                );

                etudiants.createIndex("groupe", "groupe", {
                    unique: false
                });
            }

            // Cours
            if (!database.objectStoreNames.contains("cours")) {
                database.createObjectStore("cours", {
                    keyPath: "id",
                    autoIncrement: true
                });
            }

            // Séances
            if (!database.objectStoreNames.contains("seances")) {
                const seances = database.createObjectStore("seances", {
                    keyPath: "id",
                    autoIncrement: true
                });

                seances.createIndex("coursId", "coursId", {
                    unique: false
                });
            }

            // Présences
            if (!database.objectStoreNames.contains("presences")) {
                const presences = database.createObjectStore("presences", {
                    keyPath: ["seanceId", "matricule"]
                });

                presences.createIndex("matricule", "matricule", {
                    unique: false
                });

                presences.createIndex("seanceId", "seanceId", {
                    unique: false
                });
            }
        };

        request.onsuccess = function (event) {
            db = event.target.result;

            db.onversionchange = function () {
                db.close();
            };

            resolve(db);
        };

        request.onerror = function () {
            reject(request.error);
        };
    });
}

// ========================================
// 2. ÉTUDIANTS INITIAUX
// ========================================

const etudiantsInitiaux = [
    {
        matricule: "GL3-001",
        nom: "ATANGANA",
        prenom: "Brice",
        groupe: "A"
    },
    {
        matricule: "GL3-002",
        nom: "NGO BIYONG",
        prenom: "Carine",
        groupe: "A"
    },
    {
        matricule: "GL3-003",
        nom: "FOTSO",
        prenom: "Ulrich",
        groupe: "B"
    },
    {
        matricule: "GL3-004",
        nom: "MBALLA",
        prenom: "Diane",
        groupe: "B"
    },
    {
        matricule: "GL3-005",
        nom: "TCHOUPO",
        prenom: "Kevin",
        groupe: "A"
    },
    {
        matricule: "GL3-006",
        nom: "ESSOMBA",
        prenom: "Laure",
        groupe: "B"
    }
];

// ========================================
// 3. INITIALISATION DES ÉTUDIANTS
// ========================================

async function initialiserEtudiants() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("etudiants", "readwrite");
        const store = transaction.objectStore("etudiants");

        etudiantsInitiaux.forEach(etudiant => {
            const recherche = store.get(etudiant.matricule);

            recherche.onsuccess = function () {
                // On ajoute uniquement les étudiants absents.
                // Les données déjà enregistrées ne sont pas écrasées.
                if (!recherche.result) {
                    store.add(etudiant);
                }
            };
        });

        transaction.oncomplete = () => resolve();

        transaction.onerror = () => reject(transaction.error);

        transaction.onabort = () => reject(transaction.error);
    });
}

// ========================================
// 4. AJOUTER UNE DONNÉE
// ========================================

function ajouterDonnee(magasin, donnee) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(magasin, "readwrite");
        const request = transaction.objectStore(magasin).add(donnee);

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(request.error);
    });
}

// ========================================
// 5. LIRE TOUTES LES DONNÉES
// ========================================

function lireToutesLesDonnees(magasin) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(magasin, "readonly");
        const request = transaction.objectStore(magasin).getAll();

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(request.error);
    });
}

// ========================================
// 6. LIRE UNE DONNÉE
// ========================================

function lireDonnee(magasin, cle) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(magasin, "readonly");
        const request = transaction.objectStore(magasin).get(cle);

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(request.error);
    });
}

// ========================================
// 7. MODIFIER OU ENREGISTRER UNE DONNÉE
// ========================================

function modifierDonnee(magasin, donnee) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(magasin, "readwrite");
        const request = transaction.objectStore(magasin).put(donnee);

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(request.error);
    });
}

// ========================================
// 8. SUPPRIMER UNE DONNÉE
// ========================================

function supprimerDonnee(magasin, cle) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(magasin, "readwrite");
        const request = transaction.objectStore(magasin).delete(cle);

        request.onsuccess = () => resolve();

        request.onerror = () => reject(request.error);
    });
}

// ========================================
// 9. COMPTER LES DONNÉES
// ========================================

function compterDonnees(magasin) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(magasin, "readonly");
        const request = transaction.objectStore(magasin).count();

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(request.error);
    });
}