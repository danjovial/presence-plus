
/*
========================================
 PRÉSENCE+ : APPLICATION PRINCIPALE
========================================
*/

// ========================================
// 1. NAVIGATION
// ========================================

const navigationButtons = document.querySelectorAll(".nav-link");

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);

    if (!selectedPage) return;

    selectedPage.classList.add("active");

    navigationButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageId
        );
    });

    const titres = {
        dashboard: "Tableau de bord",
        etudiants: "Gestion des étudiants",
        "fiche-etudiant": "Fiche de l'étudiant",
        cours: "Gestion des cours",
        seances: "Gestion des séances",
        appel: "Faire l'appel",
        assiduite: "Suivi de l'assiduité"
    };

    const titre = document.getElementById("page-title");

    if (titre) {
        titre.textContent = titres[pageId] || "Présence+";
    }
}

navigationButtons.forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// ========================================
// 2. DATE DU JOUR
// ========================================

function afficherDateDuJour() {
    const element = document.getElementById("current-date");

    if (!element) return;

    element.textContent = new Date().toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

// ========================================
// 3. OUTILS GÉNÉRAUX
// ========================================

function creerElement(tag, classe, texte = "") {
    const element = document.createElement(tag);

    if (classe) {
        element.className = classe;
    }

    element.textContent = texte;

    return element;
}

function obtenirDateSeance(seance) {
    return new Date(`${seance.date}T${seance.heure}`);
}

function formaterDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR");
}

function afficherMessage(message) {
    alert(message);
}

// ========================================
// 4. CONTRÔLE DES 24 HEURES
// ========================================

function appelModifiable(seance) {
    const dateSeance = obtenirDateSeance(seance);
    const maintenant = new Date();

    const difference =
        maintenant.getTime() - dateSeance.getTime();

    return (
        !Number.isNaN(dateSeance.getTime()) &&
        difference >= 0 &&
        difference <= 24 * 60 * 60 * 1000
    );
}

// ========================================
// 5. GESTION DES ÉTUDIANTS
// ========================================

function afficherTableauEtudiants(etudiants) {
    const conteneur = document.getElementById("liste-etudiants");

    if (!conteneur) return;

    conteneur.innerHTML = "";

    if (etudiants.length === 0) {
        const ligne = document.createElement("tr");
        const cellule = document.createElement("td");

        cellule.colSpan = 5;
        cellule.textContent = "Aucun étudiant trouvé.";

        ligne.appendChild(cellule);
        conteneur.appendChild(ligne);

        return;
    }

    etudiants.forEach(etudiant => {
        const ligne = document.createElement("tr");

        const celluleMatricule = document.createElement("td");
        celluleMatricule.textContent = etudiant.matricule;

        const celluleNom = document.createElement("td");
        celluleNom.textContent = etudiant.nom;

        const cellulePrenom = document.createElement("td");
        cellulePrenom.textContent = etudiant.prenom;

        const celluleGroupe = document.createElement("td");
        celluleGroupe.textContent = etudiant.groupe;

        // Bouton permettant d'ouvrir la fiche individuelle.
        const celluleAction = document.createElement("td");

        const boutonFiche = document.createElement("button");
        boutonFiche.type = "button";
        boutonFiche.className = "primary-btn";
        boutonFiche.textContent = "Voir la fiche";

        boutonFiche.addEventListener("click", () => {
            afficherFicheEtudiant(etudiant.matricule);
        });

        celluleAction.appendChild(boutonFiche);

        ligne.append(
            celluleMatricule,
            celluleNom,
            cellulePrenom,
            celluleGroupe,
            celluleAction
        );

        conteneur.appendChild(ligne);
    });
}

async function afficherEtudiants() {
    const etudiants = await lireToutesLesDonnees("etudiants");

    etudiants.sort((a, b) =>
        a.nom.localeCompare(b.nom, "fr")
    );

    afficherTableauEtudiants(etudiants);
}

// ========================================
// 6. RECHERCHE D'UN ÉTUDIANT
// ========================================

const rechercheEtudiant = document.getElementById("search-etudiant");

if (rechercheEtudiant) {
    rechercheEtudiant.addEventListener("input", async function () {
        const terme = this.value.toLowerCase().trim();

        const etudiants = await lireToutesLesDonnees("etudiants");

        const resultats = etudiants.filter(etudiant => {
            const texte = [
                etudiant.matricule,
                etudiant.nom,
                etudiant.prenom,
                etudiant.groupe
            ].join(" ").toLowerCase();

            return texte.includes(terme);
        });

        resultats.sort((a, b) =>
            a.nom.localeCompare(b.nom, "fr")
        );

        afficherTableauEtudiants(resultats);
    });
}

// ========================================
// 7. FICHE INDIVIDUELLE DE L'ÉTUDIANT
// ========================================

async function afficherFicheEtudiant(matricule) {
    const conteneur = document.getElementById(
        "fiche-etudiant-contenu"
    );

    if (!conteneur) return;

    conteneur.innerHTML = "";

    conteneur.appendChild(
        creerElement(
            "p",
            "empty-message",
            "Chargement de la fiche de l'étudiant..."
        )
    );

    try {
        const [
            etudiants,
            cours,
            seances,
            presences
        ] = await Promise.all([
            lireToutesLesDonnees("etudiants"),
            lireToutesLesDonnees("cours"),
            lireToutesLesDonnees("seances"),
            lireToutesLesDonnees("presences")
        ]);

        const etudiant = etudiants.find(
            e => e.matricule === matricule
        );

        if (!etudiant) {
            conteneur.innerHTML = "";

            conteneur.appendChild(
                creerElement(
                    "p",
                    "empty-message",
                    "Étudiant introuvable."
                )
            );

            showPage("fiche-etudiant");
            return;
        }

        conteneur.innerHTML = "";

        // On ne retient que les séances entièrement pointées.
        const seancesEffectuees = obtenirSeancesEffectuees(
            seances,
            etudiants,
            presences
        );

        // Séances auxquelles cet étudiant possède un pointage.
        const historique = seancesEffectuees
            .filter(seance =>
                presences.some(p =>
                    Number(p.seanceId) === Number(seance.id) &&
                    p.matricule === etudiant.matricule
                )
            )
            .sort((a, b) =>
                obtenirDateSeance(b) - obtenirDateSeance(a)
            );

        // ========================================
        // IDENTITÉ DE L'ÉTUDIANT
        // ========================================

        const carteIdentite = creerElement(
            "div",
            "panel fiche-identite"
        );

        const avatar = creerElement(
            "div",
            "appel-avatar fiche-avatar",
            `${etudiant.prenom?.charAt(0) || ""}${etudiant.nom?.charAt(0) || ""}`.toUpperCase()
        );

        const informations = creerElement(
            "div",
            "fiche-identite-informations"
        );

        informations.append(
            creerElement(
                "h2",
                "",
                `${etudiant.nom} ${etudiant.prenom}`
            ),
            creerElement(
                "p",
                "",
                `Matricule : ${etudiant.matricule}`
            ),
            creerElement(
                "p",
                "",
                `Groupe : ${etudiant.groupe || "Non renseigné"}`
            )
        );

        carteIdentite.append(avatar, informations);
        conteneur.appendChild(carteIdentite);

        // ========================================
        // CALCUL DE L'ASSIDUITÉ GLOBALE
        // ========================================

        const presencesGlobales = presences.filter(p =>
            p.matricule === etudiant.matricule &&
            historique.some(s =>
                Number(s.id) === Number(p.seanceId)
            )
        );

        const resultatGlobal = calculerAssiduite(
            presencesGlobales,
            historique.length
        );

        const sectionResume = creerElement(
            "div",
            "panel fiche-resume"
        );

        sectionResume.appendChild(
            creerElement("h2", "", "Assiduité globale")
        );

        const grilleResume = creerElement(
            "div",
            "stats-grid fiche-stats"
        );

        const statistiques = [
            {
                titre: "Taux d'assiduité",
                valeur: `${resultatGlobal.taux.toFixed(2)} %`
            },
            {
                titre: "Présences",
                valeur: resultatGlobal.presents
            },
            {
                titre: "Absences",
                valeur: resultatGlobal.absents
            },
            {
                titre: "Retards",
                valeur: resultatGlobal.retards
            },
            {
                titre: "Excusés",
                valeur: resultatGlobal.excuses
            },
            {
                titre: "Séances suivies",
                valeur: historique.length
            }
        ];

        statistiques.forEach(stat => {
            const carte = creerElement(
                "article",
                "stat-card fiche-stat-card"
            );

            carte.append(
                creerElement(
                    "span",
                    "stat-label",
                    stat.titre
                ),
                creerElement(
                    "h2",
                    "",
                    stat.valeur
                )
            );

            grilleResume.appendChild(carte);
        });

        sectionResume.appendChild(grilleResume);

        const statutGlobal = creerElement(
            "p",
            resultatGlobal.signale
                ? "fiche-statut fiche-statut-alerte"
                : "fiche-statut fiche-statut-ok",
            historique.length === 0
                ? "Aucune séance terminée n'est encore disponible."
                : resultatGlobal.signale
                    ? "⚠ Assiduité inférieure au seuil requis de 80 %."
                    : "✓ L'étudiant respecte le seuil d'assiduité de 80 %."
        );

        sectionResume.appendChild(statutGlobal);
        conteneur.appendChild(sectionResume);

        // ========================================
        // ASSIDUITÉ PAR COURS
        // ========================================

        const sectionCours = creerElement(
            "div",
            "panel fiche-cours"
        );

        sectionCours.appendChild(
            creerElement("h2", "", "Assiduité par cours")
        );

        if (cours.length === 0) {
            sectionCours.appendChild(
                creerElement(
                    "p",
                    "empty-message",
                    "Aucun cours enregistré."
                )
            );
        } else {
            const listeCours = creerElement(
                "div",
                "fiche-liste-cours"
            );

            cours.forEach(c => {
                const seancesCours = historique.filter(
                    s => Number(s.coursId) === Number(c.id)
                );

                const presencesCours = presences.filter(p =>
                    p.matricule === etudiant.matricule &&
                    seancesCours.some(s =>
                        Number(s.id) === Number(p.seanceId)
                    )
                );

                const resultatCours = calculerAssiduite(
                    presencesCours,
                    seancesCours.length
                );

                const carteCours = creerElement(
                    "article",
                    "fiche-cours-item"
                );

                carteCours.append(
                    creerElement(
                        "h3",
                        "",
                        c.intitule || "Cours sans intitulé"
                    ),
                    creerElement(
                        "p",
                        "",
                        `Enseignant : ${c.enseignant || "Non renseigné"}`
                    ),
                    creerElement(
                        "p",
                        "",
                        `Séances effectuées : ${seancesCours.length}`
                    ),
                    creerElement(
                        "p",
                        "fiche-cours-taux",
                        `Taux d'assiduité : ${resultatCours.taux.toFixed(2)} %`
                    )
                );

                if (seancesCours.length === 0) {
                    carteCours.appendChild(
                        creerElement(
                            "p",
                            "empty-message",
                            "Aucune séance terminée pour ce cours."
                        )
                    );
                } else {
                    const progression = creerElement(
                        "div",
                        "alert-progress-bar"
                    );

                    const remplissage = creerElement(
                        "div",
                        "alert-progress-fill"
                    );

                    remplissage.style.width =
                        `${Math.max(0, Math.min(100, resultatCours.taux))}%`;

                    progression.appendChild(remplissage);
                    carteCours.appendChild(progression);

                    carteCours.appendChild(
                        creerElement(
                            "p",
                            resultatCours.signale
                                ? "fiche-statut fiche-statut-alerte"
                                : "fiche-statut fiche-statut-ok",
                            resultatCours.signale
                                ? "Sous le seuil de 80 %"
                                : "Seuil de 80 % respecté"
                        )
                    );
                }

                listeCours.appendChild(carteCours);
            });

            sectionCours.appendChild(listeCours);
        }

        conteneur.appendChild(sectionCours);

        // ========================================
        // HISTORIQUE DES PRÉSENCES
        // ========================================

        const sectionHistorique = creerElement(
            "div",
            "panel fiche-historique"
        );

        sectionHistorique.appendChild(
            creerElement("h2", "", "Historique des séances")
        );

        if (historique.length === 0) {
            sectionHistorique.appendChild(
                creerElement(
                    "p",
                    "empty-message",
                    "Aucun historique disponible pour cet étudiant."
                )
            );
        } else {
            const tableauConteneur = creerElement(
                "div",
                "table-container"
            );

            const tableau = document.createElement("table");

            const entete = document.createElement("thead");
            const ligneEntete = document.createElement("tr");

            [
                "Date",
                "Heure",
                "Cours",
                "Thème",
                "Statut",
                "Motif"
            ].forEach(titre => {
                const th = document.createElement("th");
                th.textContent = titre;
                ligneEntete.appendChild(th);
            });

            entete.appendChild(ligneEntete);

            const corps = document.createElement("tbody");

            const libellesStatuts = {
                present: "Présent",
                absent: "Absent",
                retard: "Retard",
                excuse: "Excusé"
            };

            historique.forEach(seance => {
                const presence = presences.find(p =>
                    Number(p.seanceId) === Number(seance.id) &&
                    p.matricule === etudiant.matricule
                );

                if (!presence) return;

                const coursAssocie = cours.find(c =>
                    Number(c.id) === Number(seance.coursId)
                );

                const ligne = document.createElement("tr");

                const valeurs = [
                    formaterDate(seance.date),
                    seance.heure || "—",
                    coursAssocie?.intitule || "Cours inconnu",
                    seance.theme || "Non précisé",
                    libellesStatuts[presence.statut] || presence.statut,
                    presence.motif || "—"
                ];

                valeurs.forEach(valeur => {
                    const cellule = document.createElement("td");
                    cellule.textContent = valeur;
                    ligne.appendChild(cellule);
                });

                corps.appendChild(ligne);
            });

            tableau.append(entete, corps);
            tableauConteneur.appendChild(tableau);
            sectionHistorique.appendChild(tableauConteneur);
        }

        conteneur.appendChild(sectionHistorique);

        // Afficher la fiche une fois les données chargées.
        showPage("fiche-etudiant");

    } catch (erreur) {
        console.error(
            "Erreur lors du chargement de la fiche :",
            erreur
        );

        conteneur.innerHTML = "";

        conteneur.appendChild(
            creerElement(
                "p",
                "empty-message",
                "Impossible de charger la fiche de cet étudiant."
            )
        );

        showPage("fiche-etudiant");
    }
}

// ========================================
// 8. RETOUR À LA LISTE DES ÉTUDIANTS
// ========================================

const boutonRetourEtudiants = document.getElementById(
    "btn-retour-etudiants"
);

if (boutonRetourEtudiants) {
    boutonRetourEtudiants.addEventListener("click", () => {
        showPage("etudiants");
    });
}

// ========================================
// 9. IMPORTATION DES ÉTUDIANTS CSV
// ========================================

function analyserLigneCSV(ligne, separateur) {
    const valeurs = [];
    let valeur = "";
    let entreGuillemets = false;

    for (let i = 0; i < ligne.length; i++) {
        const caractere = ligne[i];

        if (caractere === '"') {
            if (entreGuillemets && ligne[i + 1] === '"') {
                valeur += '"';
                i++;
            } else {
                entreGuillemets = !entreGuillemets;
            }
        } else if (caractere === separateur && !entreGuillemets) {
            valeurs.push(valeur.trim());
            valeur = "";
        } else {
            valeur += caractere;
        }
    }

    valeurs.push(valeur.trim());

    return valeurs;
}

const boutonImport = document.getElementById("btn-import");
const fichierCSV = document.getElementById("csv-file");

if (boutonImport && fichierCSV) {
    boutonImport.addEventListener("click", () => {
        fichierCSV.click();
    });

    fichierCSV.addEventListener("change", async function () {
        const fichier = this.files[0];

        if (!fichier) return;

        try {
            const contenu = await fichier.text();

            const lignes = contenu
                .replace(/^\uFEFF/, "")
                .split(/\r?\n/)
                .filter(ligne => ligne.trim() !== "");

            if (lignes.length < 2) {
                afficherMessage("Le fichier CSV ne contient aucune donnée.");
                return;
            }

            const separateur = lignes[0].includes(";") ? ";" : ",";

            const entetes = analyserLigneCSV(
                lignes[0],
                separateur
            ).map(entete =>
                entete.toLowerCase().trim().normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
            );

            const indexMatricule = entetes.indexOf("matricule");
            const indexNom = entetes.indexOf("nom");
            const indexPrenom = entetes.indexOf("prenom");
            const indexGroupe = entetes.indexOf("groupe");

            if (
                indexMatricule === -1 ||
                indexNom === -1 ||
                indexPrenom === -1 ||
                indexGroupe === -1
            ) {
                afficherMessage(
                    "Colonnes attendues : matricule, nom, prenom, groupe."
                );
                return;
            }

            let ajoutes = 0;
            let doublons = 0;

            for (let i = 1; i < lignes.length; i++) {
                const valeurs = analyserLigneCSV(
                    lignes[i],
                    separateur
                );

                const etudiant = {
                    matricule: valeurs[indexMatricule]?.trim(),
                    nom: valeurs[indexNom]?.trim(),
                    prenom: valeurs[indexPrenom]?.trim(),
                    groupe: valeurs[indexGroupe]?.trim()
                };

                if (
                    !etudiant.matricule ||
                    !etudiant.nom ||
                    !etudiant.prenom ||
                    !etudiant.groupe
                ) {
                    continue;
                }

                try {
                    await ajouterDonnee("etudiants", etudiant);
                    ajoutes++;
                } catch (erreur) {
                    if (erreur.name === "ConstraintError") {
                        doublons++;
                    } else {
                        throw erreur;
                    }
                }
            }

            await afficherEtudiants();
            await actualiserTableauDeBord();

            afficherMessage(
                `Importation terminée.\n` +
                `Étudiants ajoutés : ${ajoutes}\n` +
                `Doublons ignorés : ${doublons}`
            );

        } catch (erreur) {
            console.error("Erreur d'importation :", erreur);
            afficherMessage("Une erreur est survenue pendant l'importation.");
        }

        this.value = "";
    });
}

/*
========================================
 10. GESTION DES COURS
========================================
*/

const formulaireCours = document.getElementById("form-cours");

if (formulaireCours) {
    formulaireCours.addEventListener("submit", async function (event) {
        event.preventDefault();

        const intitule = document.getElementById("intitule-cours").value.trim();
        const enseignant = document.getElementById("enseignant-cours").value.trim();
        const volume = Number(document.getElementById("volume-cours").value);

        if (!intitule || !enseignant || !volume || volume <= 0) {
            afficherMessage("Veuillez renseigner correctement tous les champs.");
            return;
        }

        try {
            await ajouterDonnee("cours", {
                intitule,
                enseignant,
                volume,
                createdAt: new Date().toISOString()
            });

            this.reset();

            await afficherCours();
            await chargerCoursDansSelecteurs();
            await chargerCoursGenerateurTest();
            await actualiserTableauDeBord();

            afficherMessage("Cours ajouté avec succès.");

        } catch (erreur) {
            console.error("Erreur lors de l'ajout du cours :", erreur);
            afficherMessage("Impossible d'ajouter le cours.");
        }
    });
}

// ========================================
// AFFICHER LES COURS
// ========================================

async function afficherCours() {
    const conteneur = document.getElementById("liste-cours");

    if (!conteneur) return;

    const cours = await lireToutesLesDonnees("cours");

    conteneur.innerHTML = "";

    if (cours.length === 0) {
        conteneur.textContent = "Aucun cours enregistré.";
        return;
    }

    cours.forEach(c => {
        const ligne = creerElement("div", "course-item");

        const volume =
            c.volume ??
            c.volumeHoraire ??
            c.volume_horaire ??
            c.heures;

        ligne.append(
            creerElement(
                "h3",
                "course-title",
                c.intitule || "Cours sans intitulé"
            ),

            creerElement(
                "p",
                "course-teacher",
                `Enseignant : ${c.enseignant || "Non renseigné"}`
            ),

            creerElement(
                "p",
                "course-volume",
                `Volume horaire : ${
                    volume !== undefined && volume !== null
                        ? volume + " h"
                        : "Non renseigné"
                }`
            )
        );

        conteneur.appendChild(ligne);
    });
}

// ========================================
// 11. CHARGEMENT DES COURS DANS LES SELECT
// ========================================

async function chargerCoursDansSelecteurs() {
    const cours = await lireToutesLesDonnees("cours");

    const selectSeance = document.getElementById("seance-cours");

    if (selectSeance) {
        const ancienneValeur = selectSeance.value;

        selectSeance.innerHTML = "";

        const optionInitiale = document.createElement("option");
        optionInitiale.value = "";
        optionInitiale.textContent = "Choisir un cours";

        selectSeance.appendChild(optionInitiale);

        cours.forEach(c => {
            const option = document.createElement("option");

            option.value = c.id;
            option.textContent = c.intitule;

            selectSeance.appendChild(option);
        });

        selectSeance.value = ancienneValeur;
    }
}

// ========================================
// 12. GÉNÉRATEUR DE 12 SÉANCES DE TEST
// ========================================

function installerGenerateurSeancesTest() {
    const section = document.getElementById("seances");
    const listeSeances = document.getElementById("liste-seances");

    if (!section || !listeSeances) return;

    if (document.getElementById("generateur-seances-test")) return;

    const panneau = creerElement("div", "panel");
    panneau.id = "generateur-seances-test";

    const titre = creerElement(
        "h2",
        "",
        "Générateur de séances de test"
    );

    const description = creerElement(
        "p",
        "",
        "Crée automatiquement les 12 séances nécessaires à notre exercice."
    );

    const selectCours = document.createElement("select");
    selectCours.id = "cours-seances-test";

    const optionInitiale = document.createElement("option");
    optionInitiale.value = "";
    optionInitiale.textContent = "Sélectionner un cours";

    selectCours.appendChild(optionInitiale);

    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.id = "btn-generer-seances-test";
    bouton.className = "primary-btn";
    bouton.textContent = "Générer les 12 séances de test";

    panneau.append(
        titre,
        description,
        selectCours,
        bouton
    );

    listeSeances.parentNode.insertBefore(panneau, listeSeances);

    bouton.addEventListener("click", async function () {
        const coursId = Number(selectCours.value);

        if (!coursId) {
            afficherMessage("Veuillez sélectionner un cours.");
            return;
        }

        const confirmation = confirm(
            "Voulez-vous générer les 12 séances de test ?"
        );

        if (!confirmation) return;

        const dates = [
            "2027-01-05",
            "2027-01-08",
            "2027-01-12",
            "2027-01-15",
            "2027-01-19",
            "2027-01-22",
            "2027-01-26",
            "2027-01-29",
            "2027-02-02",
            "2027-02-05",
            "2027-02-09",
            "2027-02-12"
        ];

        try {
            bouton.disabled = true;
            bouton.textContent = "Génération en cours...";

            const seancesExistantes =
                await lireToutesLesDonnees("seances");

            let ajoutees = 0;
            let doublons = 0;

            for (let i = 0; i < dates.length; i++) {
                const date = dates[i];
                const heure = "08:00";

                const existe = seancesExistantes.some(seance =>
                    Number(seance.coursId) === coursId &&
                    seance.date === date &&
                    seance.heure === heure
                );

                if (existe) {
                    doublons++;
                    continue;
                }

                await ajouterDonnee("seances", {
                    coursId,
                    date,
                    heure,
                    duree: 120,
                    theme: `TEST - Séance ${i + 1}`,
                    createdAt: new Date().toISOString()
                });

                ajoutees++;
            }

            await afficherSeances();
            await chargerSeancesAppel();
            await actualiserTableauDeBord();

            afficherMessage(
                "Génération terminée !\n\n" +
                `Séances créées : ${ajoutees}\n` +
                `Doublons ignorés : ${doublons}\n` +
                "Total prévu : 12"
            );

        } catch (erreur) {
            console.error(
                "Erreur de génération des séances :",
                erreur
            );

            afficherMessage(
                "Une erreur est survenue pendant la génération."
            );

        } finally {
            bouton.disabled = false;
            bouton.textContent = "Générer les 12 séances de test";
        }
    });

    chargerCoursGenerateurTest();
}

// ========================================
// CHARGER LES COURS DU GÉNÉRATEUR
// ========================================

async function chargerCoursGenerateurTest() {
    const select = document.getElementById("cours-seances-test");

    if (!select) return;

    const cours = await lireToutesLesDonnees("cours");

    const ancienneValeur = select.value;

    select.innerHTML = "";

    const optionInitiale = document.createElement("option");
    optionInitiale.value = "";
    optionInitiale.textContent = "Sélectionner un cours";

    select.appendChild(optionInitiale);

    cours.forEach(c => {
        const option = document.createElement("option");

        option.value = c.id;
        option.textContent = c.intitule;

        select.appendChild(option);
    });

    select.value = ancienneValeur;
}

// ========================================
// 13. CRÉATION DES SÉANCES
// ========================================

const formulaireSeance = document.getElementById("form-seance");

if (formulaireSeance) {
    formulaireSeance.addEventListener("submit", async function (event) {
        event.preventDefault();

        const coursId = Number(document.getElementById("seance-cours").value);
        const date = document.getElementById("seance-date").value;
        const heure = document.getElementById("seance-heure").value;
        const duree = Number(document.getElementById("seance-duree").value);
        const theme = document.getElementById("seance-theme").value.trim();

        if (!coursId || !date || !heure || !duree || duree <= 0) {
            afficherMessage("Veuillez renseigner les informations de la séance.");
            return;
        }

        const dateSeance = new Date(`${date}T${heure}`);

        if (Number.isNaN(dateSeance.getTime())) {
            afficherMessage("La date ou l'heure est invalide.");
            return;
        }

        if (dateSeance.getTime() < Date.now()) {
            afficherMessage("La date de la séance doit être dans le futur.");
            return;
        }

        try {
            const seances = await lireToutesLesDonnees("seances");

            const existe = seances.some(seance =>
                Number(seance.coursId) === coursId &&
                seance.date === date &&
                seance.heure === heure
            );

            if (existe) {
                afficherMessage(
                    "Une séance existe déjà pour ce cours à cette date et à cette heure."
                );
                return;
            }

            await ajouterDonnee("seances", {
                coursId,
                date,
                heure,
                duree,
                theme,
                createdAt: new Date().toISOString()
            });

            this.reset();

            await afficherSeances();
            await chargerSeancesAppel();
            await actualiserTableauDeBord();

            afficherMessage("Séance créée avec succès.");

        } catch (erreur) {
            console.error(erreur);
            afficherMessage("Impossible de créer la séance.");
        }
    });
}

// ========================================
// 14. AFFICHER LES SÉANCES
// ========================================

async function afficherSeances() {
    const conteneur = document.getElementById("liste-seances");

    if (!conteneur) return;

    const [seances, cours] = await Promise.all([
        lireToutesLesDonnees("seances"),
        lireToutesLesDonnees("cours")
    ]);

    conteneur.innerHTML = "";

    if (seances.length === 0) {
        conteneur.textContent = "Aucune séance programmée.";
        return;
    }

    seances.sort((a, b) =>
        obtenirDateSeance(b) - obtenirDateSeance(a)
    );

    seances.forEach(seance => {
        const coursAssocie = cours.find(
            c => Number(c.id) === Number(seance.coursId)
        );

        const ligne = creerElement("div", "session-item");

        ligne.append(
            creerElement(
                "h3",
                "session-title",
                coursAssocie ? coursAssocie.intitule : "Cours inconnu"
            ),
            creerElement(
                "p",
                "session-date",
                `Date : ${formaterDate(seance.date)} à ${seance.heure}`
            ),
            creerElement(
                "p",
                "session-duration",
                `Durée : ${seance.duree} minute(s)`
            ),
            creerElement(
                "p",
                "session-theme",
                `Thème : ${seance.theme || "Non précisé"}`
            )
        );

        conteneur.appendChild(ligne);
    });
}

// ========================================
// 15. CHARGER LES SÉANCES POUR L'APPEL
// ========================================

async function chargerSeancesAppel() {
    const select = document.getElementById("appel-seance");

    if (!select) return;

    const [seances, cours] = await Promise.all([
        lireToutesLesDonnees("seances"),
        lireToutesLesDonnees("cours")
    ]);

    const ancienneValeur = select.value;

    select.innerHTML = "";

    const optionInitiale = document.createElement("option");
    optionInitiale.value = "";
    optionInitiale.textContent = "Sélectionner une séance";

    select.appendChild(optionInitiale);

    seances.sort((a, b) =>
        obtenirDateSeance(b) - obtenirDateSeance(a)
    );

    seances.forEach(seance => {
        const coursAssocie = cours.find(
            c => Number(c.id) === Number(seance.coursId)
        );

        const option = document.createElement("option");

        option.value = seance.id;

        option.textContent =
            `${coursAssocie?.intitule || "Cours inconnu"} — ` +
            `${formaterDate(seance.date)} à ${seance.heure}`;

        select.appendChild(option);
    });

    if (ancienneValeur) {
        select.value = ancienneValeur;
    }

    if (select.value) {
        await afficherListeAppel();
    }
}

/*
========================================
 16. VARIABLES DE L'APPEL
========================================
*/

let appelEnCours = null;

// ========================================
// 17. AFFICHER LA LISTE D'APPEL
// ========================================

async function afficherListeAppel() {
    const select = document.getElementById("appel-seance");
    const conteneur = document.getElementById("liste-appel");
    const resume = document.getElementById("appel-resume");
    const boutonEnregistrer = document.getElementById("btn-enregistrer-appel");

    if (!select || !conteneur || !resume) return;

    const seanceId = Number(select.value);

    conteneur.innerHTML = "";
    resume.innerHTML = "";
    appelEnCours = null;

    if (boutonEnregistrer) {
        boutonEnregistrer.disabled = true;
    }

    if (!seanceId) {
        conteneur.appendChild(
            creerElement(
                "p",
                "empty-message",
                "Sélectionnez une séance pour commencer l'appel."
            )
        );
        return;
    }

    const [seance, etudiants, presences] = await Promise.all([
        lireDonnee("seances", seanceId),
        lireToutesLesDonnees("etudiants"),
        lireToutesLesDonnees("presences")
    ]);

    if (!seance) {
        conteneur.textContent = "Séance introuvable.";
        return;
    }

    appelEnCours = seance;

    const modifiable = appelModifiable(seance);

    etudiants.sort((a, b) =>
        a.nom.localeCompare(b.nom, "fr")
    );

    if (etudiants.length === 0) {
        conteneur.appendChild(
            creerElement(
                "p",
                "empty-message",
                "Aucun étudiant n'est enregistré dans la base de données."
            )
        );
        return;
    }

    if (!modifiable) {
        conteneur.appendChild(
            creerElement(
                "div",
                "appel-verrouille",
                "Le pointage est verrouillé. Il est modifiable uniquement pendant les 24 heures suivant le début de la séance."
            )
        );
    }

    const outils = creerElement("div", "appel-outils");

    const recherche = document.createElement("input");
    recherche.type = "search";
    recherche.id = "recherche-appel";
    recherche.placeholder = "Rechercher un étudiant...";
    recherche.setAttribute(
        "aria-label",
        "Rechercher un étudiant par nom ou matricule"
    );

    const filtreGroupe = document.createElement("select");
    filtreGroupe.id = "filtre-groupe-appel";
    filtreGroupe.setAttribute("aria-label", "Filtrer par groupe");

    const optionTous = document.createElement("option");
    optionTous.value = "";
    optionTous.textContent = "Tous les groupes";
    filtreGroupe.appendChild(optionTous);

    const groupes = [...new Set(
        etudiants.map(e => e.groupe).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "fr"));

    groupes.forEach(groupe => {
        const option = document.createElement("option");
        option.value = groupe;
        option.textContent = `Groupe ${groupe}`;
        filtreGroupe.appendChild(option);
    });

    const boutonTousPresents = document.createElement("button");
    boutonTousPresents.type = "button";
    boutonTousPresents.className = "appel-tous-presents";
    boutonTousPresents.textContent = "✓ Tout marquer présent";
    boutonTousPresents.disabled = !modifiable;

    outils.append(
        recherche,
        filtreGroupe,
        boutonTousPresents
    );

    conteneur.appendChild(outils);

    const listeEtudiants = creerElement("div", "appel-etudiants");
    listeEtudiants.id = "appel-etudiants";

    etudiants.forEach(etudiant => {
        const presenceExistante = presences.find(p =>
            Number(p.seanceId) === seanceId &&
            p.matricule === etudiant.matricule
        );

        const statutInitial = presenceExistante?.statut || "present";

        const ligne = creerElement("article", "appel-item");

        ligne.dataset.matricule = etudiant.matricule;
        ligne.dataset.groupe = etudiant.groupe || "";
        ligne.dataset.nom = `${etudiant.nom} ${etudiant.prenom}`.toLowerCase();

        const identite = creerElement("div", "appel-identite");

        const initiales = `${etudiant.prenom?.charAt(0) || ""}${etudiant.nom?.charAt(0) || ""}`;

        const avatar = creerElement(
            "div",
            "appel-avatar",
            initiales.toUpperCase()
        );

        const informations = creerElement("div", "appel-informations");

        informations.append(
            creerElement(
                "strong",
                "appel-nom",
                `${etudiant.nom} ${etudiant.prenom}`
            ),
            creerElement(
                "small",
                "appel-matricule",
                etudiant.matricule
            ),
            creerElement(
                "span",
                "appel-groupe",
                `Groupe ${etudiant.groupe || "Non défini"}`
            )
        );

        identite.append(avatar, informations);

        const boutons = creerElement("div", "statut-buttons");

        const statuts = [
            {
                valeur: "present",
                texte: "Présent",
                classe: "statut-present"
            },
            {
                valeur: "absent",
                texte: "Absent",
                classe: "statut-absent"
            },
            {
                valeur: "retard",
                texte: "Retard",
                classe: "statut-retard"
            },
            {
                valeur: "excuse",
                texte: "Excusé",
                classe: "statut-excuse"
            }
        ];

        statuts.forEach(optionStatut => {
            const bouton = document.createElement("button");

            bouton.type = "button";
            bouton.className = `statut-btn ${optionStatut.classe}`;
            bouton.textContent = optionStatut.texte;
            bouton.dataset.statut = optionStatut.valeur;

            if (statutInitial === optionStatut.valeur) {
                bouton.classList.add("selected");
            }

            bouton.disabled = !modifiable;

            bouton.addEventListener("click", () => {
                boutons.querySelectorAll(".statut-btn").forEach(btn => {
                    btn.classList.remove("selected");
                });

                bouton.classList.add("selected");

                actualiserResumeAppel();
            });

            boutons.appendChild(bouton);
        });

        ligne.append(identite, boutons);
        listeEtudiants.appendChild(ligne);
    });

    conteneur.appendChild(listeEtudiants);

    recherche.addEventListener("input", filtrerListeAppel);
    filtreGroupe.addEventListener("change", filtrerListeAppel);

    boutonTousPresents.addEventListener("click", () => {
        listeEtudiants.querySelectorAll(".appel-item").forEach(ligne => {
            ligne.querySelectorAll(".statut-btn").forEach(bouton => {
                bouton.classList.toggle(
                    "selected",
                    bouton.dataset.statut === "present"
                );
            });
        });

        actualiserResumeAppel();
    });

    if (boutonEnregistrer) {
        boutonEnregistrer.disabled = !modifiable;
    }

    actualiserResumeAppel();
}

// ========================================
// 18. RECHERCHE ET FILTRE DE L'APPEL
// ========================================

function filtrerListeAppel() {
    const recherche = document.getElementById("recherche-appel");
    const filtreGroupe = document.getElementById("filtre-groupe-appel");
    const liste = document.getElementById("appel-etudiants");

    if (!recherche || !filtreGroupe || !liste) return;

    const terme = recherche.value.toLowerCase().trim();
    const groupeChoisi = filtreGroupe.value;

    liste.querySelectorAll(".appel-item").forEach(ligne => {
        const correspondRecherche =
            ligne.dataset.nom.includes(terme) ||
            ligne.dataset.matricule.toLowerCase().includes(terme);

        const correspondGroupe =
            !groupeChoisi ||
            ligne.dataset.groupe === groupeChoisi;

        ligne.hidden = !(correspondRecherche && correspondGroupe);
    });
}

// ========================================
// 19. RÉSUMÉ DU POINTAGE
// ========================================

function actualiserResumeAppel() {
    const conteneur = document.getElementById("liste-appel");
    const resume = document.getElementById("appel-resume");

    if (!conteneur || !resume) return;

    const compteurs = {
        present: 0,
        absent: 0,
        retard: 0,
        excuse: 0,
        nonRenseigne: 0
    };

    const lignes = conteneur.querySelectorAll(".appel-item");

    lignes.forEach(ligne => {
        const boutonSelectionne = ligne.querySelector(
            ".statut-btn.selected"
        );

        if (boutonSelectionne) {
            const statut = boutonSelectionne.dataset.statut;

            if (
                Object.prototype.hasOwnProperty.call(
                    compteurs,
                    statut
                )
            ) {
                compteurs[statut]++;
            }
        } else {
            compteurs.nonRenseigne++;
        }
    });

    const total = lignes.length;

    resume.innerHTML = "";

    const donneesResume = [
        {
            titre: "Présents",
            valeur: compteurs.present,
            classe: "resume-present"
        },
        {
            titre: "Absents",
            valeur: compteurs.absent,
            classe: "resume-absent"
        },
        {
            titre: "Retards",
            valeur: compteurs.retard,
            classe: "resume-retard"
        },
        {
            titre: "Excusés",
            valeur: compteurs.excuse,
            classe: "resume-excuse"
        }
    ];

    donneesResume.forEach(donnee => {
        const carte = creerElement("div", `resume-card ${donnee.classe}`);

        carte.append(
            creerElement("span", "resume-valeur", donnee.valeur),
            creerElement("span", "resume-titre", donnee.titre)
        );

        resume.appendChild(carte);
    });

    const progression = creerElement("div", "appel-progression");

    const texteProgression = creerElement(
        "p",
        "appel-progression-texte",
        `Étudiants pointés : ${total - compteurs.nonRenseigne} / ${total}`
    );

    const barre = creerElement("div", "appel-progress-bar");
    const remplissage = creerElement("div", "appel-progress-fill");

    const pourcentage = total > 0
        ? ((total - compteurs.nonRenseigne) / total) * 100
        : 0;

    remplissage.style.width = `${pourcentage}%`;

    barre.appendChild(remplissage);
    progression.append(texteProgression, barre);

    resume.appendChild(progression);
}

// ========================================
// 20. ENREGISTRER LE POINTAGE
// ========================================

const boutonEnregistrerAppel = document.getElementById(
    "btn-enregistrer-appel"
);

if (boutonEnregistrerAppel) {
    boutonEnregistrerAppel.addEventListener("click", async function () {
        if (!appelEnCours) {
            afficherMessage("Veuillez sélectionner une séance.");
            return;
        }

        if (!appelModifiable(appelEnCours)) {
            afficherMessage(
                "Le délai de modification de 24 heures est dépassé."
            );
            return;
        }

        const lignes = document.querySelectorAll(
            "#liste-appel .appel-item"
        );

        if (lignes.length === 0) {
            afficherMessage("Aucun étudiant à enregistrer.");
            return;
        }

        const donneesPresence = [];

        for (const ligne of lignes) {
            const matricule = ligne.dataset.matricule;

            const boutonSelectionne = ligne.querySelector(
                ".statut-btn.selected"
            );

            if (!boutonSelectionne) {
                afficherMessage(
                    `Veuillez sélectionner un statut pour ${matricule}.`
                );
                return;
            }

            donneesPresence.push({
                seanceId: Number(appelEnCours.id),
                matricule,
                statut: boutonSelectionne.dataset.statut,
                motif: "",
                updatedAt: new Date().toISOString()
            });
        }

        try {
            this.disabled = true;
            this.textContent = "Enregistrement...";

            for (const presence of donneesPresence) {
                await modifierDonnee("presences", presence);
            }

            afficherMessage("Appel enregistré avec succès.");

            await afficherListeAppel();
            await afficherAlertes();
            await actualiserTableauDeBord();

        } catch (erreur) {
            console.error("Erreur d'enregistrement :", erreur);

            afficherMessage(
                "Une erreur est survenue pendant l'enregistrement."
            );

        } finally {
            this.textContent = "✓ Enregistrer l'appel";

            if (appelEnCours) {
                this.disabled = !appelModifiable(appelEnCours);
            } else {
                this.disabled = true;
            }
        }
    });
}

// ========================================
// 21. CALCUL DE L'ASSIDUITÉ
// ========================================

function calculerAssiduite(presencesEtudiant, nombreSeances) {
    if (nombreSeances <= 0) {
        return {
            presents: 0,
            absents: 0,
            retards: 0,
            excuses: 0,
            penalitesRetards: 0,
            totalPrisEnCompte: 0,
            taux: 0,
            signale: false
        };
    }

    const presents = presencesEtudiant.filter(
        p => p.statut === "present"
    ).length;

    const absents = presencesEtudiant.filter(
        p => p.statut === "absent"
    ).length;

    const retards = presencesEtudiant.filter(
        p => p.statut === "retard"
    ).length;

    const excuses = presencesEtudiant.filter(
        p => p.statut === "excuse"
    ).length;

    const penalitesRetards = Math.floor(retards / 3);

    const totalPrisEnCompte =
        presents + retards + excuses - penalitesRetards;

    const taux = (totalPrisEnCompte / nombreSeances) * 100;

    return {
        presents,
        absents,
        retards,
        excuses,
        penalitesRetards,
        totalPrisEnCompte,
        taux: Math.round(taux * 100) / 100,
        signale: taux < 80
    };
}

// ========================================
// 22. DÉTERMINER LES SÉANCES EFFECTUÉES
// ========================================

function obtenirSeancesEffectuees(seances, etudiants, presences) {
    return seances.filter(seance => {
        return (
            etudiants.length > 0 &&
            etudiants.every(etudiant =>
                presences.some(p =>
                    Number(p.seanceId) === Number(seance.id) &&
                    p.matricule === etudiant.matricule
                )
            )
        );
    });
}

// ========================================
// 23. CALCULER LES ALERTES D'ASSIDUITÉ
// ========================================

async function obtenirAlertes() {
    const [etudiants, cours, seances, presences] = await Promise.all([
        lireToutesLesDonnees("etudiants"),
        lireToutesLesDonnees("cours"),
        lireToutesLesDonnees("seances"),
        lireToutesLesDonnees("presences")
    ]);

    const alertes = [];

    cours.forEach(c => {
        const seancesCours = seances.filter(
            s => Number(s.coursId) === Number(c.id)
        );

        const seancesEffectuees = obtenirSeancesEffectuees(
            seancesCours,
            etudiants,
            presences
        );

        const nombreSeances = seancesEffectuees.length;

        if (nombreSeances === 0) return;

        etudiants.forEach(etudiant => {
            const presencesEtudiant = presences.filter(p =>
                p.matricule === etudiant.matricule &&
                seancesEffectuees.some(
                    s => Number(s.id) === Number(p.seanceId)
                )
            );

            const resultat = calculerAssiduite(
                presencesEtudiant,
                nombreSeances
            );

            if (resultat.signale) {
                alertes.push({
                    etudiant,
                    cours: c,
                    taux: resultat.taux,
                    resultat,
                    nombreSeances
                });
            }
        });
    });

    return alertes;
}

// ========================================
// 24. AFFICHER LES ALERTES
// ========================================

async function afficherAlertes() {
    const conteneur = document.getElementById("liste-alertes");

    if (!conteneur) return;

    const alertes = await obtenirAlertes();

    conteneur.innerHTML = "";

    if (alertes.length === 0) {
        conteneur.appendChild(
            creerElement(
                "p",
                "empty-message",
                "Aucune alerte d'assiduité. Tous les étudiants respectent le seuil de 80 %."
            )
        );
    } else {
        alertes.sort((a, b) => a.taux - b.taux);

        alertes.forEach(alerte => {
            const carte = creerElement("article", "alert-card");

            const entete = creerElement("div", "alert-card-header");

            const identite = creerElement("div", "alert-identite");

            identite.append(
                creerElement(
                    "h3",
                    "alert-nom",
                    `${alerte.etudiant.nom} ${alerte.etudiant.prenom}`
                ),
                creerElement(
                    "p",
                    "alert-matricule",
                    alerte.etudiant.matricule
                )
            );

            const badge = creerElement(
                "span",
                "alert-badge",
                "Sous le seuil"
            );

            entete.append(identite, badge);

            const cours = creerElement(
                "p",
                "alert-cours",
                `Cours : ${alerte.cours.intitule}`
            );

            const tauxSection = creerElement("div", "alert-taux-section");

            const tauxTexte = creerElement(
                "span",
                "alert-taux-label",
                "Taux d'assiduité"
            );

            const tauxValeur = creerElement(
                "strong",
                "alert-taux",
                `${alerte.taux.toFixed(2)} %`
            );

            tauxSection.append(tauxTexte, tauxValeur);

            const barre = creerElement("div", "alert-progress-bar");
            const remplissage = creerElement(
                "div",
                "alert-progress-fill"
            );

            const tauxLimite = Math.max(
                0,
                Math.min(100, alerte.taux)
            );

            remplissage.style.width = `${tauxLimite}%`;

            if (alerte.taux < 50) {
                remplissage.classList.add("alert-danger");
            } else {
                remplissage.classList.add("alert-warning");
            }

            barre.appendChild(remplissage);

            const seances = creerElement(
                "p",
                "alert-seances",
                `${alerte.nombreSeances} séance(s) prise(s) en compte`
            );

            const avertissement = creerElement(
                "div",
                "alert-status",
                "⚠ Assiduité inférieure au seuil requis de 80 %."
            );

            carte.append(
                entete,
                cours,
                tauxSection,
                barre,
                seances,
                avertissement
            );

            conteneur.appendChild(carte);
        });
    }

    const compteur = document.getElementById("total-alertes");

    if (compteur) {
        compteur.textContent = alertes.length;
    }
}

// ========================================
// 25. TABLEAU DE BORD
// ========================================

async function actualiserTableauDeBord() {
    const [
        nombreEtudiants,
        nombreCours,
        nombreSeances,
        alertes
    ] = await Promise.all([
        compterDonnees("etudiants"),
        compterDonnees("cours"),
        compterDonnees("seances"),
        obtenirAlertes()
    ]);

    const elementEtudiants = document.getElementById("total-etudiants");
    const elementCours = document.getElementById("total-cours");
    const elementSeances = document.getElementById("total-seances");
    const elementAlertes = document.getElementById("total-alertes");

    if (elementEtudiants) {
        elementEtudiants.textContent = nombreEtudiants;
    }

    if (elementCours) {
        elementCours.textContent = nombreCours;
    }

    if (elementSeances) {
        elementSeances.textContent = nombreSeances;
    }

    if (elementAlertes) {
        elementAlertes.textContent = alertes.length;
    }
}

// ========================================
// 26. INITIALISATION DE L'APPLICATION
// ========================================

async function initialiserApplication() {
    try {
        await ouvrirBaseDeDonnees();

        await initialiserEtudiants();

        afficherDateDuJour();

        await Promise.all([
            afficherEtudiants(),
            afficherCours(),
            afficherSeances(),
            chargerCoursDansSelecteurs()
        ]);

        installerGenerateurSeancesTest();

        await chargerSeancesAppel();

        await afficherAlertes();

        await actualiserTableauDeBord();

        console.log("Présence+ est initialisée correctement.");

    } catch (erreur) {
        console.error(
            "Erreur lors de l'initialisation de Présence+ :",
            erreur
        );

        afficherMessage(
            "Impossible de démarrer l'application. Vérifiez la base de données."
        );
    }
}

// ========================================
// 27. ÉVÉNEMENT DE CHANGEMENT DE SÉANCE
// ========================================

const selectAppel = document.getElementById("appel-seance");

if (selectAppel) {
    selectAppel.addEventListener("change", afficherListeAppel);
}

// ========================================
// 28. LANCEMENT DE L'APPLICATION
// ========================================

document.addEventListener(
    "DOMContentLoaded",
    initialiserApplication
);
