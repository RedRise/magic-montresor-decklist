const TOC = [
  { id: 'overview', label: "Vue d'ensemble" },
  { id: 'navigation', label: 'Navigation' },
  { id: 'decks', label: 'Page Decks' },
  { id: 'deck-detail', label: 'Page Deck Detail' },
  { id: 'scrape', label: 'Page Scrape' },
  { id: 'reduction', label: 'Algorithme de reduction' },
  { id: 'tips', label: 'Raccourcis et astuces' },
];

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="mt-12 mb-4 scroll-mt-20 border-b border-gray-200 pb-2 text-2xl font-bold text-gray-900 dark:border-gray-700 dark:text-gray-100"
    >
      {children}
    </h2>
  );
}

function SubHeading({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h3
      id={id}
      className="mt-8 mb-3 scroll-mt-20 text-lg font-semibold text-gray-800 dark:text-gray-200"
    >
      {children}
    </h3>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{children}</p>;
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-mono text-gray-800 dark:bg-gray-800 dark:text-gray-300">
      {children}
    </code>
  );
}

function InfoBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="my-4 rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-800 dark:bg-indigo-900/20">
      <p className="mb-1 text-sm font-semibold text-indigo-700 dark:text-indigo-300">{title}</p>
      <div className="text-sm text-gray-600 dark:text-gray-400">{children}</div>
    </div>
  );
}

function FeatureCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
      <p className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-200">{title}</p>
      <div className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">{children}</div>
    </div>
  );
}

export function DocsPage() {
  return (
    <div className="relative lg:grid lg:grid-cols-[200px_1fr] lg:gap-8">
      {/* Sidebar TOC */}
      <nav className="hidden lg:block">
        <div className="sticky top-20">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Sur cette page
          </p>
          <ul className="space-y-2 border-l border-gray-200 dark:border-gray-700">
            {TOC.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="block border-l-2 border-transparent py-0.5 pl-3 text-sm text-gray-600 transition-colors hover:border-indigo-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Main content */}
      <article className="min-w-0">
        <h1 className="mb-2 text-3xl font-bold text-gray-900 dark:text-gray-100">
          Documentation Montresor
        </h1>
        <P>
          Guide complet de l'interface utilisateur de Montresor, votre outil de gestion de decks
          Magic: The Gathering.
        </P>

        {/* ─── Vue d'ensemble ─── */}
        <SectionHeading id="overview">Vue d'ensemble</SectionHeading>
        <P>
          Montresor est un outil de gestion de decks Magic: The Gathering concu pour scraper les
          donnees de metagame depuis des sources externes, parcourir et analyser vos decks,
          les reduire en version 40 cartes, et les exporter au format PDF.
        </P>
        <div className="my-6 grid gap-4 sm:grid-cols-2">
          <FeatureCard title="Scraping de metagame">
            Importez automatiquement les decks competitifs depuis les formats Standard, Modern,
            Pauper et Legacy avec leurs donnees de metagame (tier, meta share, archetype).
          </FeatureCard>
          <FeatureCard title="Analyse de decks">
            Visualisez la courbe de mana, la composition par type de carte, la distribution de
            couleurs et le CMC moyen de chaque deck.
          </FeatureCard>
          <FeatureCard title="Reduction 40 cartes">
            Reduisez automatiquement ou manuellement vos decks 60 cartes en version 40 cartes,
            avec overlay visuel des cartes incluses, reduites et exclues.
          </FeatureCard>
          <FeatureCard title="Export PDF">
            Selectionnez plusieurs decks et exportez-les en un seul document PDF, en version
            60 ou 40 cartes.
          </FeatureCard>
        </div>

        {/* ─── Navigation ─── */}
        <SectionHeading id="navigation">Navigation</SectionHeading>
        <P>
          La barre de navigation en haut de page contient le logo Montresor, les liens vers les
          differentes sections, et le bouton de basculement du mode sombre.
        </P>

        <SubHeading>Liens de navigation</SubHeading>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            <Code>Decks</Code> — Page principale listant tous les decks importes
          </li>
          <li>
            <Code>Scrape</Code> — Interface de scraping pour importer de nouveaux decks
          </li>
          <li>
            <Code>Docs</Code> — Cette page de documentation
          </li>
        </ul>
        <P>
          Le lien actif est mis en surbrillance en indigo. Les liens inactifs sont en gris et
          changent de couleur au survol.
        </P>

        <SubHeading>Mode sombre</SubHeading>
        <P>
          Le bouton en haut a droite de la barre de navigation permet de basculer entre le mode
          clair et le mode sombre. La preference est sauvegardee dans le <Code>localStorage</Code> du
          navigateur et sera restauree automatiquement lors de votre prochaine visite.
        </P>

        {/* ─── Page Decks ─── */}
        <SectionHeading id="decks">Page Decks</SectionHeading>
        <P>
          La page Decks est le hub central de l'application. Elle affiche tous les decks importes
          dans un tableau interactif avec des fonctionnalites de recherche, filtrage, tri,
          generation et export.
        </P>

        <SubHeading>Tableau des decks</SubHeading>
        <P>
          Le tableau affiche les colonnes suivantes. Cliquez sur les en-tetes pour trier par
          ordre croissant ou decroissant.
        </P>
        <div className="my-4 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <tr>
                <th className="px-4 py-2">Colonne</th>
                <th className="px-4 py-2">Description</th>
                <th className="px-4 py-2">Triable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-600 dark:divide-gray-800 dark:text-gray-400">
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Name</td>
                <td className="px-4 py-2">Nom de l'archetype du deck</td>
                <td className="px-4 py-2">Oui</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Format</td>
                <td className="px-4 py-2">Format du deck (Modern, Standard, etc.)</td>
                <td className="px-4 py-2">Oui</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Meta Share</td>
                <td className="px-4 py-2">Pourcentage de presence dans le metagame</td>
                <td className="px-4 py-2">Oui</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Category</td>
                <td className="px-4 py-2">Archetype : Aggro, Control, Combo ou Midrange</td>
                <td className="px-4 py-2">Non</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Colors</td>
                <td className="px-4 py-2">Identite de couleur du deck (pips WUBRG)</td>
                <td className="px-4 py-2">Non</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">40</td>
                <td className="px-4 py-2">Indique si une version 40 cartes existe</td>
                <td className="px-4 py-2">Non</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Ped.</td>
                <td className="px-4 py-2">Deck pedagogique (enseignment)</td>
                <td className="px-4 py-2">Non</td>
              </tr>
            </tbody>
          </table>
        </div>

        <SubHeading>Recherche et filtres</SubHeading>
        <P>
          La barre de filtres situee au-dessus du tableau permet de combiner plusieurs criteres
          de recherche :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Recherche textuelle</strong> —
            Filtrage en temps reel par nom de deck (avec debounce de 300ms)
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Filtre par format</strong> —
            Menu deroulant pour selectionner un format specifique ou afficher tous les formats
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Filtre par couleur</strong> —
            5 boutons WUBRG cliquables. Les boutons actifs sont entoures d'un anneau indigo.
            Plusieurs couleurs peuvent etre selectionnees simultanement.
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Compteur de resultats</strong> —
            Affiche le nombre de decks correspondant aux filtres actifs
          </li>
        </ul>

        <SubHeading>Generation de decks</SubHeading>
        <P>
          Le panneau de generation en haut de page permet de generer automatiquement des decks
          depuis les donnees de metagame :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            Selectionnez le <strong className="text-gray-800 dark:text-gray-200">format</strong> (Standard, Modern, Pauper, Legacy)
          </li>
          <li>
            Choisissez le <strong className="text-gray-800 dark:text-gray-200">tier</strong> (1, 2 ou 3)
          </li>
          <li>
            Definissez le <strong className="text-gray-800 dark:text-gray-200">nombre</strong> de decks a generer (1-20)
          </li>
          <li>
            Cliquez sur <strong className="text-gray-800 dark:text-gray-200">Generate</strong> pour lancer la generation
          </li>
        </ul>
        <P>
          Les decks generes sont mis en surbrillance en bleu dans le tableau. Vous pouvez ensuite
          les selectionner directement pour l'export PDF via le bouton "Select for PDF".
        </P>

        <SubHeading>Reduction de decks</SubHeading>
        <P>
          Chaque deck 60 cartes peut etre reduit en version 40 cartes. L'algorithme automatique
          analyse la structure du deck et selectionne intelligemment les cartes a conserver en
          preservant l'equilibre entre terrains et sorts. Voir la section{' '}
          <a href="#reduction" className="text-indigo-600 hover:underline dark:text-indigo-400">Algorithme de reduction</a>{' '}
          pour les details complets de la logique appliquee.
        </P>
        <P>
          Deux declencheurs sont disponibles depuis la page Decks :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Reduce (par deck)</strong> —
            Bouton dans la colonne Actions de chaque ligne. Affiche "Re-reduce" si une version
            40 cartes existe deja (avec confirmation avant ecrasement).
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Reduce All</strong> —
            Reduit tous les decks qui n'ont pas encore de version 40 cartes. Affiche un compteur
            de progression et un bouton d'annulation.
          </li>
        </ul>
        <InfoBox title="Ajustement manuel">
          La reduction automatique n'est qu'un point de depart. Vous pouvez ensuite ajuster
          manuellement la version 40 cartes depuis la page de detail du deck via le bouton
          "Edit 40-card". Voir la section{' '}
          <a href="#deck-detail" className="text-indigo-600 hover:underline dark:text-indigo-400">Edition manuelle</a>{' '}
          pour le detail du processus.
        </InfoBox>

        <SubHeading>Export PDF</SubHeading>
        <P>
          L'export PDF permet de generer un document regroupant plusieurs decks :
        </P>
        <ol className="mb-4 ml-4 list-decimal space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            Cliquez sur <strong className="text-gray-800 dark:text-gray-200">Select for PDF</strong> pour activer le mode selection
          </li>
          <li>
            Cochez les decks a inclure via les cases a cocher qui apparaissent
          </li>
          <li>
            Choisissez la version dans la barre flottante en bas : <Code>60 cards</Code> (version
            complete) ou <Code>40 cards</Code> (version reduite)
          </li>
          <li>
            Cliquez sur <strong className="text-gray-800 dark:text-gray-200">Export PDF</strong> pour telecharger le document
          </li>
        </ol>
        <InfoBox title="Attention">
          Si vous selectionnez la version 40 cartes et que certains decks n'ont pas de version
          reduite, un avertissement s'affiche et ces decks seront ignores.
        </InfoBox>

        {/* ─── Page Deck Detail ─── */}
        <SectionHeading id="deck-detail">Page Deck Detail</SectionHeading>
        <P>
          La page de detail d'un deck s'ouvre en cliquant sur une ligne du tableau dans la page
          Decks. Elle affiche toutes les informations du deck avec des outils d'analyse et d'edition.
        </P>

        <SubHeading>En-tete du deck</SubHeading>
        <P>
          L'en-tete affiche les metadonnees du deck :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>Nom du deck et format</li>
          <li>Badge de categorie (Aggro, Control, Combo, Midrange)</li>
          <li>Pips de couleur WUBRG</li>
          <li>Part de metagame en pourcentage</li>
          <li>Lien vers la source originale (si disponible)</li>
          <li>Nombre total de cartes</li>
        </ul>

        <SubHeading>Modes d'affichage</SubHeading>
        <P>
          Deux modes d'affichage sont disponibles, selectionnables via un toggle. Le mode
          grille est actif par defaut.
        </P>
        <div className="my-4 grid gap-4 sm:grid-cols-2">
          <FeatureCard title="Vue Liste">
            Affiche les cartes en liste textuelle, organisees par categorie avec les quantites.
            Chaque nom de carte est un lien cliquable vers Scryfall. En mode overlay, les cartes
            incluses ont une bordure verte, les cartes avec quantite reduite une bordure ambre,
            et les cartes exclues sont barrees et grisees.
          </FeatureCard>
          <FeatureCard title="Vue Grille">
            Affiche les images des cartes dans une grille responsive. Les images sont chargees
            depuis Scryfall en lazy loading. Un badge de quantite apparait en haut a droite pour
            les cartes presentes en plusieurs exemplaires. Les indicateurs d'overlay utilisent
            des anneaux de couleur autour des images.
          </FeatureCard>
        </div>

        <SubHeading>Categories de cartes</SubHeading>
        <P>
          Les cartes sont automatiquement classees en quatre categories basees sur leur type :
        </P>
        <div className="my-4 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <tr>
                <th className="px-4 py-2">Categorie</th>
                <th className="px-4 py-2">Types inclus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-600 dark:divide-gray-800 dark:text-gray-400">
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Lands</td>
                <td className="px-4 py-2">Tous les terrains (basiques et non-basiques)</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Creatures &amp; Planeswalkers</td>
                <td className="px-4 py-2">Creatures et Planeswalkers</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Other Permanents</td>
                <td className="px-4 py-2">Enchantements, Artefacts, Batailles</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Instants &amp; Sorceries</td>
                <td className="px-4 py-2">Rituels et Ephemeres</td>
              </tr>
            </tbody>
          </table>
        </div>

        <SubHeading>Recherche de cartes</SubHeading>
        <P>
          Le champ de recherche au-dessus de la liste de cartes permet de filtrer les cartes par
          nom en temps reel (debounce 300ms). Un bouton de remise a zero apparait lorsque du
          texte est saisi.
        </P>

        <SubHeading>Overlay 40 cartes</SubHeading>
        <P>
          Lorsqu'un deck possede une version 40 cartes, la case a cocher "Show 40-card overlay"
          est disponible. Lorsqu'elle est activee :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            Les cartes <strong className="text-green-600 dark:text-green-400">incluses</strong> dans
            la version 40 cartes sont marquees d'une bordure verte
          </li>
          <li>
            Les cartes avec une <strong className="text-amber-600 dark:text-amber-400">quantite reduite</strong> sont
            marquees d'une bordure ambre (ex: 2/4 signifie 2 copies retenues sur 4)
          </li>
          <li>
            Les cartes <strong className="text-gray-400">exclues</strong> sont barrees, grisees et
            semi-transparentes
          </li>
          <li>
            La courbe de mana et les statistiques s'actualisent pour refleter la version 40 cartes
          </li>
        </ul>

        <SubHeading>Courbe de mana et statistiques</SubHeading>
        <P>
          La barre laterale droite affiche les analyses du deck :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Courbe de mana</strong> —
            Graphique en barres avec 6 buckets (CMC 0, 1, 2, 3, 4, 5+). Exclut les terrains du calcul.
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">CMC moyen</strong> —
            Cout de mana converti moyen, pondere par quantite. Se met a jour dynamiquement
            en fonction de l'overlay.
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Composition du deck</strong> —
            Barres horizontales montrant la repartition : Creatures (vert), Sorts (bleu),
            Autres permanents (ambre), Terrains (ardoise).
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Distribution de couleurs</strong> —
            Repartition en pourcentage des couleurs WUBRG parmi les cartes non-terrain.
          </li>
        </ul>

        <SubHeading>Edition manuelle de la version 40 cartes</SubHeading>
        <P>
          La reduction automatique produit un premier jet base sur des heuristiques. Cependant,
          seul le joueur connait vraiment les synergies et les choix strategiques de son deck.
          Le mode edition permet de reprendre le controle total sur la selection 40 cartes.
        </P>
        <InfoBox title="Quand utiliser l'edition manuelle ?">
          <ul className="mt-1 list-disc space-y-1 pl-4">
            <li>L'algorithme a retire une carte cle pour votre strategie</li>
            <li>Vous souhaitez privilegier certaines synergies plutot que l'efficacite brute de mana</li>
            <li>Le ratio terrains/sorts ne correspond pas a votre style de jeu</li>
            <li>Vous voulez tester une variation specifique de votre deck</li>
          </ul>
        </InfoBox>
        <P>
          Voici le processus complet d'edition :
        </P>
        <ol className="mb-4 ml-4 list-decimal space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <li>
            Cliquez sur <strong className="text-gray-800 dark:text-gray-200">Edit 40-card</strong> pour
            entrer en mode edition. La vue bascule automatiquement en liste avec des controles
            d'edition pour chaque carte.
          </li>
          <li>
            Utilisez les <strong className="text-gray-800 dark:text-gray-200">cases a cocher</strong> pour
            inclure ou exclure des cartes. Decocher une carte la retire completement de la
            version 40 cartes.
          </li>
          <li>
            Ajustez les <strong className="text-gray-800 dark:text-gray-200">quantites</strong> avec
            les boutons +/- pour chaque carte incluse. La plage va de 1 a la quantite maximale
            presente dans le deck original (affichee en gris a cote du compteur).
          </li>
          <li>
            Le <strong className="text-gray-800 dark:text-gray-200">compteur de cartes</strong> en
            haut affiche le total actuel. Il passe en vert a exactement 40 cartes, et reste
            rouge tant que le total est different de 40.
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Save</strong> — Sauvegarde votre
            selection personnalisee. Le bouton est desactive tant que le total n'est pas
            exactement 40 cartes.
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Reset to auto</strong> — Ecrase
            votre selection manuelle et relance l'algorithme automatique de reduction. Utile
            pour repartir d'une base propre.
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Cancel</strong> — Quitte le mode
            edition sans sauvegarder. Aucune modification n'est perdue dans le deck original.
          </li>
        </ol>
        <P>
          Une fois sauvegardee, votre version manuelle est preservee et sera utilisee pour
          l'overlay, l'export PDF en version 40 cartes, et la copie de decklist avec l'overlay
          actif.
        </P>

        <SubHeading>Actions du deck</SubHeading>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Copy decklist</strong> —
            Copie la liste de cartes dans le presse-papiers, formatee par categorie avec les
            quantites (ex: <Code>// Lands (24)</Code> suivi des cartes)
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Reduce / Re-reduce</strong> —
            Declenche la reduction automatique. Si une version existe deja, une confirmation
            est demandee avant l'ecrasement.
          </li>
        </ul>

        {/* ─── Page Scrape ─── */}
        <SectionHeading id="scrape">Page Scrape</SectionHeading>
        <P>
          La page Scrape permet d'importer des decks depuis des sources externes de metagame MTG.
          Elle affiche quatre cartes, une par format supporte.
        </P>

        <SubHeading>Formats supportes</SubHeading>
        <div className="my-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {['Standard', 'Modern', 'Pauper', 'Legacy'].map((format) => (
            <div
              key={format}
              className="rounded-lg border border-gray-200 bg-white p-3 text-center dark:border-gray-700 dark:bg-gray-800/50"
            >
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{format}</p>
            </div>
          ))}
        </div>

        <SubHeading>Statut et actions</SubHeading>
        <P>
          Chaque carte de format affiche son statut actuel et les actions disponibles :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Non scrape</strong> —
            Carte en indigo avec bouton "Scrape" pour lancer l'import
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Deja scrape</strong> —
            Carte grisee avec bouton "Re-scrape" qui demande confirmation avant de relancer
          </li>
        </ul>

        <SubHeading>Suivi du job</SubHeading>
        <P>
          Pendant le scraping, la carte affiche un indicateur anime avec le texte "Scraping...".
          Le statut est actualise automatiquement toutes les 2 secondes. A la fin :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            <strong className="text-green-600 dark:text-green-400">Succes</strong> —
            Boite verte affichant le nombre d'archetypes trouves et de decks sauvegardes
          </li>
          <li>
            <strong className="text-red-600 dark:text-red-400">Echec</strong> —
            Boite rouge avec le message d'erreur
          </li>
        </ul>

        {/* ─── Algorithme de reduction ─── */}
        <SectionHeading id="reduction">Algorithme de reduction</SectionHeading>
        <P>
          L'algorithme de reduction transforme un deck 60 cartes en version 40 cartes jouable.
          Il procede en plusieurs etapes successives pour maintenir l'equilibre du deck tout en
          respectant sa strategie originale.
        </P>

        <SubHeading>Etape 1 : Calcul du ratio de terrains cible</SubHeading>
        <P>
          L'algorithme commence par determiner combien de terrains conserver. Il calcule un
          nombre cible proportionnel au ratio terrains/sorts du deck original, borne entre
          15 et 18 terrains.
        </P>
        <div className="my-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Formule
          </p>
          <p className="font-mono text-sm text-gray-800 dark:text-gray-200">
            terrains_cible = clamp(round(40 x terrains_actuels / total_cartes), 15, 18)
          </p>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Exemple : un deck avec 24 terrains sur 60 cartes donne un ratio de 0.4, soit
            40 x 0.4 = 16 terrains cibles.
          </p>
        </div>

        <SubHeading>Etape 2 : Reduction des terrains de base</SubHeading>
        <P>
          Les terrains de base (Plains, Island, Swamp, Mountain, Forest) sont reduits en premier,
          de maniere proportionnelle. Si un deck joue 10 Forets et 6 Iles, la reduction conserve
          ce ratio. L'algorithme utilise un arrondi par partie fractionnaire pour distribuer
          equitablement les coupes.
        </P>
        <P>
          Si le nombre de terrains est encore superieur a la cible apres cette etape, les terrains
          non-basiques sont retires un par un, en commencant par ceux presents en plus grand nombre.
        </P>

        <SubHeading>Etape 3 : Identification des win conditions</SubHeading>
        <P>
          Avant de retirer des sorts, l'algorithme identifie les cartes cles du deck pour les
          proteger :
        </P>
        <ul className="mb-4 ml-4 list-disc space-y-1 text-sm text-gray-600 dark:text-gray-400">
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Carte au CMC le plus eleve</strong> —
            Consideree comme la menace principale du deck (finisher)
          </li>
          <li>
            <strong className="text-gray-800 dark:text-gray-200">Carte avec "damage" ou "deals"</strong> —
            Detectee par analyse du texte Oracle, identifiee comme source de degats directe
          </li>
        </ul>
        <P>
          Ces cartes beneficient d'une protection : elles conservent au minimum 1 copie dans le
          deck reduit.
        </P>

        <SubHeading>Etape 4 : Score et retrait des sorts</SubHeading>
        <P>
          Les sorts (cartes non-terrain) restants sont evalues par un score composite. A chaque
          iteration, la carte avec le score le plus bas est retiree d'une copie, jusqu'a atteindre
          40 cartes.
        </P>
        <div className="my-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Formule du score
          </p>
          <p className="font-mono text-sm text-gray-800 dark:text-gray-200">
            score = efficacite_mana + bonus_quantite - penalite_cmc
          </p>
          <div className="mt-3 space-y-1 text-xs text-gray-600 dark:text-gray-400">
            <p>
              <Code>efficacite_mana</Code> = 1 / (cout_mana + 1) — favorise les cartes a faible cout
            </p>
            <p>
              <Code>bonus_quantite</Code> = nombre_copies x 0.3 — les cartes en 4 exemplaires
              sont jugees plus importantes par le deckbuilder original
            </p>
            <p>
              <Code>penalite_cmc</Code> = max(0, cout_mana - 3) x 0.5 — penalise les cartes couteuses
              au-dela de 3 manas
            </p>
          </div>
        </div>

        <SubHeading>Regles de protection</SubHeading>
        <P>
          Pendant le retrait des sorts, certaines cartes sont protegees et ne peuvent pas descendre
          en dessous d'un seuil minimum :
        </P>
        <div className="my-4 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <tr>
                <th className="px-4 py-2">Type de carte</th>
                <th className="px-4 py-2">Copies minimum</th>
                <th className="px-4 py-2">Raison</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-600 dark:divide-gray-800 dark:text-gray-400">
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Cartes "core" (4 copies dans l'original)</td>
                <td className="px-4 py-2">2</td>
                <td className="px-4 py-2">Cartes centrales de la strategie du deck</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Win conditions</td>
                <td className="px-4 py-2">1</td>
                <td className="px-4 py-2">Sources de victoire identifiees par l'analyse</td>
              </tr>
              <tr className="bg-white dark:bg-gray-900">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">Autres cartes</td>
                <td className="px-4 py-2">0</td>
                <td className="px-4 py-2">Peuvent etre entierement retirees si necessaire</td>
              </tr>
            </tbody>
          </table>
        </div>
        <InfoBox title="Fallback sur les terrains">
          Si toutes les cartes non-terrain ont atteint leur seuil minimum et que le deck depasse
          encore 40 cartes, l'algorithme retire des terrains supplementaires en dernier recours.
        </InfoBox>

        <SubHeading>Ajustement manuel apres reduction</SubHeading>
        <P>
          L'algorithme automatique constitue un point de depart solide, mais il ne peut pas
          capturer toutes les subtilites d'un deck : synergies specifiques, combos, ou preferences
          de jeu personnelles. C'est pourquoi la version 40 cartes peut toujours etre ajustee
          manuellement depuis la page de detail du deck.
        </P>
        <P>
          Le bouton <strong className="text-gray-800 dark:text-gray-200">"Edit 40-card"</strong> ouvre
          le mode edition ou vous pouvez inclure/exclure des cartes et ajuster les quantites
          librement. Votre selection manuelle est sauvegardee et remplace la version automatique.
          A tout moment, le bouton "Reset to auto" permet de revenir a la reduction algorithmique.
        </P>

        {/* ─── Raccourcis et astuces ─── */}
        <SectionHeading id="tips">Raccourcis et astuces</SectionHeading>

        <div className="my-4 space-y-3">
          <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
              1
            </span>
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Previsualisation Scryfall
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Survolez le nom d'une carte pour afficher l'image Scryfall dans une infobulle.
                Fonctionne en vue liste et en mode edition.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
              2
            </span>
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Liens Scryfall
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                En vue liste, cliquez sur le nom d'une carte pour ouvrir sa page sur Scryfall
                dans un nouvel onglet.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
              3
            </span>
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Copie formatee
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Le bouton "Copy decklist" copie la liste au format texte avec des sections par
                categorie et les quantites. Si l'overlay 40 cartes est actif, c'est la version
                reduite qui est copiee.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
              4
            </span>
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Filtres de couleur combinables
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Les boutons de couleur WUBRG fonctionnent en mode additif : activez plusieurs
                couleurs pour voir les decks contenant au moins l'une d'entre elles. Un anneau
                indigo indique les couleurs actives.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
              5
            </span>
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Decks generes
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Apres une generation, les decks crees sont mis en surbrillance en bleu dans le
                tableau. Utilisez "Select for PDF" pour les selectionner rapidement pour l'export.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/50">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
              6
            </span>
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Vue grille par defaut
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                La page de detail affiche les cartes en grille par defaut. Les images sont chargees
                en lazy loading depuis l'API Scryfall pour de meilleures performances.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-gray-200 pt-6 dark:border-gray-700">
          <P>
            Montresor est un projet open-source de gestion de decks Magic: The Gathering.
          </P>
        </div>
      </article>
    </div>
  );
}
